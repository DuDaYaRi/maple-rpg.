'use strict';

/* ============================================================
   단풍 RPG — 픽셀 아트 / 패럴랙스 배경 / 이펙트 드로잉
   2단계 그래픽 업그레이드:
     · 캐릭터 다프레임 애니메이션(호흡·눈깜빡임·걷기·점프·사다리·3연타 포즈)
     · 장비 외형 디테일(목검/강철 롱소드/작열의 대검/모자 3종)
     · 몬스터 스쿼시&스트레치·갓 흔들림·네발 달리기·보스 출렁임/표정
     · 다층 시차 스크롤 배경 + 환경 파티클
     · 전투/스킬/레벨업 이펙트 강화
   ============================================================ */
const PU = 3; // 캐릭터 픽셀 단위

function pxRect(ctx, x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/* '#ffcf6a' + 알파 → 'rgba(255,207,106,a)' — 그라데이션 정지점에 쓴다 */
function rgbaOf(hex, a) {
  if (typeof hex !== 'string' || hex.charAt(0) !== '#') return hex;
  let h = hex.slice(1);
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  if (!isFinite(n)) return hex;
  return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
}

/* 속성별 타격 팔레트 — 물리(불꽃·금빛) / 화살(연두) / 마법(보라) */
const HIT_ATTR = {
  physical: { core: '#fff6cc', spark: '#ffe9a8', chunk: '#ffd98a', ring: '#fff2c0', flash: '#fffdf2' },
  arrow: { core: '#eafff2', spark: '#a8ffd2', chunk: '#8ef2c0', ring: '#c8ffe8', flash: '#f2fff8' },
  magic: { core: '#f7ecff', spark: '#d8b4ff', chunk: '#b77aff', ring: '#e4ccff', flash: '#fbf4ff' },
  melody: { core: '#fffbe6', spark: '#ffe06a', chunk: '#ffd06a', ring: '#fff2c0', flash: '#fffdf0' },
  /* 3-1단계 — 나이트의 성스러운 검기 */
  holy: { core: '#ffffff', spark: '#fff2c0', chunk: '#ffdf8a', ring: '#fff6d8', flash: '#ffffff' }
};

function pixelCircle(ctx, cx, cy, r, c, step) {
  ctx.fillStyle = c;
  const st = step || 3;
  for (let y = -r; y < r; y += st) {
    const hw = Math.sqrt(Math.max(0, r * r - y * y));
    if (hw <= 0) continue;
    ctx.fillRect(Math.round(cx - hw), Math.round(cy + y), Math.round(hw * 2), st);
  }
}

function seededRng(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/* 프레임마다 난수를 만들지 않도록 결정적 해시 */
function hash01(n) {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/* 픽셀 느낌을 유지하는 굵은 선(사지·줄기) */
function pxStroke(ctx, x0, y0, x1, y1, w, c) {
  const dx = x1 - x0, dy = y1 - y0;
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (PU * 0.55)));
  const rw = Math.max(1, Math.round(w));
  ctx.fillStyle = c;
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    ctx.fillRect(Math.round(x0 + dx * k - rw / 2), Math.round(y0 + dy * k - rw / 2), rw, rw);
  }
}

/* ============================================================
   6단계(3·4순위) — 생성 일러스트 에셋
     · 배경 원화 3종 / 보스 컷인 2종 / NPC 초상화 2종
     · 이미지가 아직 로드되지 않았으면 기존 절차적 배경으로 폴백
   ============================================================ */
const ART_ASSETS = {
  'bg-town': 'assets/bg-town.webp',
  'bg-hill': 'assets/bg-hill.webp',
  'bg-highland': 'assets/bg-highland.webp',
  /* v38 — 안개 단풍 해안도 원화 배경으로 통일 */
  'bg-coast': 'assets/bg-coast.webp',
  'cutin-kingslime': 'assets/cutin-kingslime.webp',
  'cutin-arka': 'assets/cutin-arka.webp',
  'portrait-mari': 'assets/portrait-mari.webp',
  'portrait-deokpal': 'assets/portrait-deokpal.webp',
  /* 2단계 — 유준 초상화 · 표정 바리에이션 · 컷신 일러스트 */
  'portrait-yujun': 'assets/portrait-yujun.webp',
  'portrait-yujun-happy': 'assets/portrait-yujun-happy.webp',
  'portrait-yujun-surprise': 'assets/portrait-yujun-surprise.webp',
  'portrait-yujun-resolve': 'assets/portrait-yujun-resolve.webp',
  'portrait-mari-happy': 'assets/portrait-mari-happy.webp',
  'portrait-mari-worry': 'assets/portrait-mari-worry.webp',
  'portrait-deokpal-laugh': 'assets/portrait-deokpal-laugh.webp',
  'portrait-deokpal-serious': 'assets/portrait-deokpal-serious.webp',
  'cutscene-cabin': 'assets/cutscene-cabin.webp',
  'cutscene-ensemble': 'assets/cutscene-ensemble.webp',
  'cutscene-score': 'assets/cutscene-score.webp',
  /* 3차 — 구름 위의 단풍 길 · 잊혀진 시계탑 · 성소 제단 */
  'bg-cloud_road': 'assets/bg-cloud_road.webp',
  'bg-clocktower': 'assets/bg-clocktower.webp',
  'bg-sanctum': 'assets/bg-sanctum.webp',
  'cutin-cronos': 'assets/cutin-cronos.webp',
  /* 3번 — 유준의 오두막 마당 */
  'bg-home': 'assets/bg-home.webp',
  /* 2단계 — 신규 거점 배경 (5~8장) */
  'bg-root_village': 'assets/bg-root_village.webp',
  'bg-tide_port': 'assets/bg-tide_port.webp',
  'bg-mail_stop': 'assets/bg-mail_stop.webp',
  /* 4단계 — 확장 맵 현지 NPC 초상화 */
  'portrait-soha': 'assets/portrait-soha.webp',
  'portrait-noeul': 'assets/portrait-noeul.webp',
  'portrait-haram': 'assets/portrait-haram.webp',
  'portrait-dodam': 'assets/portrait-dodam.webp',
  /* 2단계 — 신규 NPC 4인 · 은동이 초상화 */
  'portrait-danbi': 'assets/portrait-danbi.webp',
  'portrait-hyeonbok': 'assets/portrait-hyeonbok.webp',
  'portrait-isol': 'assets/portrait-isol.webp',
  'portrait-sundeok': 'assets/portrait-sundeok.webp',
  'portrait-eundong': 'assets/portrait-eundong.webp',
  /* 3단계 — 잔향의 마을 · 조율사 */
  'bg-echo_village': 'assets/bg-echo_village.webp',
  'portrait-tuner': 'assets/portrait-tuner.webp',
  'npc-tuner-latale-sheet': 'assets/npc-tuner-latale-sheet.png'
};

/* ============================================================
   v39 — 바닥·발판·사다리·소품 화풍 통일
     · tools/gen_tiles.py 가 픽셀 단위로 그린 PNG를 public/assets/tiles/ 에서 읽는다
     · 이미지가 아직 없으면(테스트·로드 실패) 기존 절차적 그리기로 폴백
   ============================================================ */
const TILE_DIR = 'assets/tiles/';
const TILE_SET_IDS = ['town', 'hill', 'boss', 'highland', 'star_boss', 'coast', 'shipwreck',
  'cloud_road', 'clocktower', 'sanctum', 'my_home', 'home_room',
  /* 2단계 — 잔뿌리골(풀밭) · 물때포구(모래) · 구름 정거장(나무 마루) */
  'root_village', 'root_boss', 'tide_port', 'tide_reef', 'mail_stop', 'mail_storm',
  /* 3단계 — 잔향의 마을 */
  'echo_village'];
/* 밧줄 사다리를 쓰는 지역 — 바닷가·난파선·구름 길 */
const TILE_ROPE_SETS = { coast: 1, shipwreck: 1, cloud_road: 1 };
/* 생성 일러스트 소품 (의뢰 게시판은 images 생성기로 만든 스프라이트) */
const TILE_PROP_NAMES = ['lamp', 'fence', 'mailbox', 'sign', 'anchor', 'buoy', 'driftwood',
  'lighthouse', 'mast', 'lifeboat', 'cauldron'];
const TILE_GROUND_ANCHOR = 8;   // ground-*.png 위에서 지면선(발)까지의 픽셀
const TILE_PLAT = { cap: 30, mid: 72, anchor: 8, h: 44 };
const TILE_LADDER = { wood: { w: 28, step: 30, h: 30 }, rope: { w: 22, step: 36, h: 36 } };
const TILE_QUESTBOARD = 'assets/prop-questboard.png';

const TileArt = {
  images: {},
  patterns: {},

  url(name) { return TILE_DIR + name + '.png'; },

  load() {
    if (typeof Image === 'undefined') return;
    const load = (key, src) => {
      if (this.images[key]) return;
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
      this.images[key] = img;
    };
    for (const id of TILE_SET_IDS) {
      load('ground-' + id, this.url('ground-' + id));
      load('plat-' + id, this.url('plat-' + id));
    }
    load('ladder-wood', this.url('ladder-wood'));
    load('ladder-rope', this.url('ladder-rope'));
    for (const n of TILE_PROP_NAMES) load('prop-' + n, this.url('prop-' + n));
    load('prop-questboard', TILE_QUESTBOARD);
    load('prop-cabin', 'assets/prop-cabin.png');
  },

  ready(img) { return !!(img && img.complete && img.naturalWidth > 0); },

  get(key) { return this.ready(this.images[key]) ? this.images[key] : null; },

  styleOf(map) {
    const id = (map && (map.tileSet || map.id)) || 'town';
    return TILE_SET_IDS.indexOf(id) >= 0 ? id : 'town';
  },

  ground(map) { return this.get('ground-' + this.styleOf(map)); },
  plat(map) { return this.get('plat-' + this.styleOf(map)); },
  ladder(map) {
    const kind = TILE_ROPE_SETS[this.styleOf(map)] ? 'rope' : 'wood';
    return this.get('ladder-' + kind);
  },
  prop(name) { return this.get('prop-' + name); },

  /* 가운데 72px 조각을 가로 반복 패턴으로 (매 프레임 createPattern 방지) */
  platPattern(ctx, img, style) {
    const key = 'plat-' + (style || 'town');
    let pat = this.patterns[key];
    if (pat && this.patterns[key + ':ctx'] === ctx) return pat;
    if (typeof ctx.createPattern !== 'function' || typeof document === 'undefined' ||
        !document.createElement) return null;
    const c = document.createElement('canvas');
    c.width = TILE_PLAT.mid;
    c.height = img.height;
    const g = c.getContext && c.getContext('2d');
    if (!g) return null;
    g.drawImage(img, TILE_PLAT.cap, 0, TILE_PLAT.mid, img.height, 0, 0, TILE_PLAT.mid, img.height);
    pat = ctx.createPattern(c, 'repeat');
    this.patterns[key] = pat;
    this.patterns[key + ':ctx'] = ctx;
    return pat;
  }
};

const PLAYER_SHEET_CONFIG = {
  default: { path: 'assets/player-latale-sheet.png', cellW: 170, cellH: 186, anchorX: 79.83, anchorY: 173.22 },
  archer: { path: 'assets/player-latale-archer-sheet.png', cellW: 170, cellH: 186, anchorX: 72.84, anchorY: 175.29 },
  mage: { path: 'assets/player-latale-mage-sheet.png', cellW: 214, cellH: 186, anchorX: 73.70, anchorY: 175.22 }
};
/* v37 — 로프/사다리 타기 전용 라테일풍 시트 (뒷모습 4프레임, 직업별) */
const CLIMB_SHEET_CONFIG = {
  default: { path: 'assets/player-climb-sheet.png', cellW: 190, cellH: 210, anchorX: 95, anchorY: 202, frames: 4 },
  archer: { path: 'assets/player-climb-archer-sheet.png', cellW: 190, cellH: 210, anchorX: 95, anchorY: 202, frames: 4 },
  mage: { path: 'assets/player-climb-mage-sheet.png', cellW: 190, cellH: 210, anchorX: 95, anchorY: 202, frames: 4 }
};
const PLAYER_SHEET_FRAME_WIDTH = PLAYER_SHEET_CONFIG.default.cellW;
const PLAYER_SHEET_FRAME_HEIGHT = PLAYER_SHEET_CONFIG.default.cellH;
const PLAYER_SHEET_SCALE = 0.5;
/* 프레임별 검날 중심(셀 좌표, 발밑 기준) — 강화 무기 광채를 검 위에 얹는다 */
const PLAYER_SHEET_BLADE = [
  [[14, -58], [13, -58], [14, -60], [13, -59], [15, -55]],
  [[-16, -70], [-20, -68], [-23, -79], [-23, -75], [-12, -69]],
  [[-17, -80], [0, -70], [3, -74], [9, -78], [1, -65]],
  [[11, -51], [-24, -136], [52, -91], [41, -99], [7, -49]]
];
/* 직업별 무기 오라 기준점(셀 좌표, 발밑 기준) — +5 강화 광채를 활·스태프 위에 얹는다 */
const PLAYER_SHEET_AURA = {
  archer: {
    /* 활의 휴대 그립 → 시위를 당긴 손 → 발사 자세의 활 중심 */
    tint: ['rgba(186,255,208,0.5)', 'rgba(120,235,160,0.16)', 'rgba(120,255,180,0)'],
    rows: [
      [[39, -47], [39, -47], [40, -46], [38, -47], [39, -47]],
      [[27, -73], [24, -72], [28, -71], [27, -72], [26, -73]],
      [[33, -66], [32, -64], [33, -65], [31, -66], [32, -65]],
      [[37, -80], [47, -96], [60, -87], [67, -89], [32, -56]]
    ]
  },
  mage: {
    /* 스태프 수정 머리 — 대기·이동은 어깨 위, 공격은 앞으로 뻗은 끝 */
    tint: ['rgba(220,198,255,0.5)', 'rgba(168,132,255,0.16)', 'rgba(150,120,255,0)'],
    rows: [
      [[41, -141], [42, -140], [41, -141], [42, -140], [41, -141]],
      [[44, -137], [45, -136], [46, -135], [45, -136], [44, -137]],
      [[46, -135], [47, -133], [46, -134], [45, -135], [46, -135]],
      [[36, -133], [76, -109], [111, -105], [124, -106], [53, -120]]
    ]
  }
};

const NPC_SHEET_CONFIG = {
  healer: {
    path: 'assets/npc-healer-latale-sheet.png',
    cellW: 94, cellH: 173, anchorX: 40.11, anchorY: 169.00
  },
  shop: {
    path: 'assets/npc-shop-latale-sheet.png',
    cellW: 105, cellH: 169, anchorX: 45.68, anchorY: 166.00
  },
  /* 4단계 — 확장 맵 현지 NPC (캐릭터 키 170px → 게임 0.5배 = 약 85px, 유준과 같은 키) */
  starwatcher: {
    path: 'assets/npc-soha-latale-sheet.png',
    cellW: 105, cellH: 173, anchorX: 53.42, anchorY: 171.00
  },
  lighthouse: {
    path: 'assets/npc-noeul-latale-sheet.png',
    cellW: 102, cellH: 173, anchorX: 42.19, anchorY: 171.00
  },
  postman: {
    path: 'assets/npc-haram-latale-sheet.png',
    cellW: 96, cellH: 173, anchorX: 54.73, anchorY: 171.00
  },
  clockwright: {
    path: 'assets/npc-dodam-latale-sheet.png',
    cellW: 129, cellH: 173, anchorX: 73.67, anchorY: 171.00
  },
  /* 2단계 — 잔뿌리골 · 물때포구 · 구름 정거장 NPC 4인 */
  danbi: {
    path: 'assets/npc-danbi-latale-sheet.png',
    cellW: 92, cellH: 179, anchorX: 45.80, anchorY: 169.00
  },
  hyeonbok: {
    path: 'assets/npc-hyeonbok-latale-sheet.png',
    cellW: 79, cellH: 176, anchorX: 39.20, anchorY: 169.00
  },
  isol: {
    path: 'assets/npc-isol-latale-sheet.png',
    cellW: 72, cellH: 177, anchorX: 36.10, anchorY: 169.00
  },
  sundeok: {
    path: 'assets/npc-sundeok-latale-sheet.png',
    cellW: 78, cellH: 191, anchorX: 39.20, anchorY: 169.00
  },
  /* 3단계 — 잔향의 마을 악기장 */
  tuner: {
    path: 'assets/npc-tuner-latale-sheet.png',
    cellW: 89, cellH: 172, anchorX: 42.05, anchorY: 170.00
  }
};

/* 현지 NPC 발밑/손 위치의 빛무리 — 시트·폴백 좌표 (발밑 기준) */
const NPC_GLOW = {
  healer: { sheet: [15, 53], fallback: [19, 63], r: 15, color: '168,255,200' },
  shop: { sheet: [19, 39], fallback: [-16, 24], r: 20, color: '255,217,138' },
  starwatcher: { sheet: [2, 96], fallback: [0, 78], r: 14, color: '190,214,255' },
  lighthouse: { sheet: [18, 44], fallback: [16, 34], r: 22, color: '150,255,220' },
  postman: { sheet: [16, 62], fallback: [14, 52], r: 12, color: '255,236,190' },
  clockwright: { sheet: [22, 58], fallback: [18, 48], r: 16, color: '255,200,110' },
  danbi: { sheet: [14, 62], fallback: [0, 52], r: 14, color: '168,224,160' },
  hyeonbok: { sheet: [12, 38], fallback: [10, 30], r: 18, color: '255,214,150' },
  isol: { sheet: [10, 54], fallback: [8, 44], r: 12, color: '240,216,255' },
  sundeok: { sheet: [16, 44], fallback: [14, 36], r: 16, color: '160,214,196' },
  tuner: { sheet: [12, 52], fallback: [10, 42], r: 16, color: '200,184,255' }
};

/* NPC 이름표 색 — 대화 역할별로 다르게 */
const NPC_TAG_COLOR = {
  healer: '#b6ffd4', shop: '#ffd98a',
  starwatcher: '#cfe4ff', lighthouse: '#9bd8df', postman: '#ffe0a8', clockwright: '#ffd06a',
  danbi: '#a8e0a0', hyeonbok: '#c8d8e8', isol: '#f0d8ff', sundeok: '#8fcbb8',
  tuner: '#c8b8ff', echo_danbi: '#9fb8c8', echo_isol: '#b8c8d8', echo_hyeonbok: '#a8b8c0'
};

const MOB_SHEET_CONFIG = {
  slime: {
    path: 'assets/mob-slime-latale-sheet.png',
    cellW: 95, cellH: 63, anchorX: 47.5, anchorY: 59, scale: 1.5
  },
  mushroom: {
    path: 'assets/mob-mushroom-latale-sheet.png',
    cellW: 98, cellH: 97, anchorX: 49, anchorY: 93, scale: 1.5
  },
  pig: {
    path: 'assets/mob-pig-latale-sheet.png',
    cellW: 103, cellH: 80, anchorX: 51.5, anchorY: 76, scale: 1.5
  },
  star_sprite: {
    path: 'assets/mob-star_sprite-latale-sheet.png',
    cellW: 67, cellH: 100, anchorX: 33.5, anchorY: 82, scale: 1.5
  },
  crystal_golem: {
    path: 'assets/mob-crystal_golem-latale-sheet.png',
    cellW: 139, cellH: 125, anchorX: 69.5, anchorY: 121, scale: 1.5
  },
  mist_crab: {
    path: 'assets/mob-mist_crab-latale-sheet.png',
    cellW: 106, cellH: 77, anchorX: 53, anchorY: 73, scale: 1.5
  },
  wraith_sailor: {
    path: 'assets/mob-wraith_sailor-latale-sheet.png',
    cellW: 105, cellH: 132, anchorX: 52.5, anchorY: 117, scale: 1.5
  },
  /* 4단계 — 보스는 플레이어(약 89px)의 2.2~2.9배로 그린다 (scale 곱해서 렌더) */
  boss: {
    path: 'assets/mob-boss-latale-sheet.png',
    cellW: 202, cellH: 189, anchorX: 101, anchorY: 185, scale: 2.15
  },
  boss2: {
    /* v37 — 아르카 재디자인(220×235 셀·기준점 110,199) · 발밑 기준 유지 */
    path: 'assets/mob-boss2-latale-sheet.png',
    cellW: 220, cellH: 235, anchorX: 110, anchorY: 199, scale: 2.05
  },
  boss3: {
    path: 'assets/mob-boss3-latale-sheet.png',
    cellW: 201, cellH: 260, anchorX: 100.5, anchorY: 239, scale: 2.05
  },
  /* 3차 — 구름 길 · 시계탑 몬스터 · 레이드 보스 */
  cloud_spirit: {
    path: 'assets/mob-cloud_spirit-latale-sheet.png',
    cellW: 145, cellH: 106, anchorX: 72.5, anchorY: 88, scale: 1.5
  },
  sky_knight: {
    path: 'assets/mob-sky_knight-latale-sheet.png',
    cellW: 87, cellH: 102, anchorX: 43.5, anchorY: 98, scale: 1.5
  },
  clock_doll: {
    path: 'assets/mob-clock_doll-latale-sheet.png',
    cellW: 80, cellH: 116, anchorX: 40, anchorY: 112, scale: 1.5
  },
  clock_guard: {
    path: 'assets/mob-clock_guard-latale-sheet.png',
    cellW: 100, cellH: 139, anchorX: 50, anchorY: 135, scale: 1.5
  },
  boss4: {
    path: 'assets/mob-boss4-latale-sheet.png',
    cellW: 213, cellH: 254, anchorX: 106.5, anchorY: 232, scale: 2.1
  },
  /* 2단계 — 거점 수호 보스 3종 (체격 2.2~2.9배) */
  boss_water: {
    path: 'assets/mob-boss_water-latale-sheet.png',
    cellW: 200, cellH: 221, anchorX: 100, anchorY: 217, scale: 2.15
  },
  boss_whale: {
    path: 'assets/mob-boss_whale-latale-sheet.png',
    cellW: 162, cellH: 214, anchorX: 81, anchorY: 192, scale: 2.25
  },
  boss_mail: {
    path: 'assets/mob-boss_mail-latale-sheet.png',
    cellW: 301, cellH: 229, anchorX: 150.5, anchorY: 211, scale: 2.1
  }
};

const PET_SHEET_CONFIG = {
  eundong: {
    path: 'assets/pet-eundong-latale-sheet.png',
    cellW: 140, cellH: 100, anchorX: 70.04, anchorY: 95.00, frames: 4
  }
};

const TOWN_BUILDINGS = [
  { id: 'healer', name: '치유사의 오두막', path: 'assets/town-healer-hut.png', x: 470, w: 240, h: 205 },
  { id: 'shop', name: '덕팔의 잡화점', path: 'assets/town-shop.png', x: 742, w: 302, h: 200 },
  { id: 'arch', name: '모닥불 광장 아치', path: 'assets/town-arch.png', x: 940, w: 201, h: 190 }
];

/* 마을 건물 시트 로더 — Image가 없는 스모크 테스트 환경도 안전하다. */
const TownSheet = {
  images: { healer: null, shop: null, arch: null },
  failed: { healer: false, shop: false, arch: false },
  status: { healer: 'idle', shop: 'idle', arch: 'idle' },

  load() {
    if (typeof Image === 'undefined') return;
    for (const building of TOWN_BUILDINGS) {
      const id = building.id;
      if (this.images[id] || this.failed[id]) continue;
      try {
        const image = new Image();
        image.decoding = 'async';
        this.status[id] = 'loading';
        image.onload = () => { this.status[id] = 'ready'; };
        image.onerror = () => {
          this.failed[id] = true;
          this.status[id] = 'failed';
          this.images[id] = null;
        };
        this.images[id] = image;
        image.src = building.path;
      } catch (e) {
        this.failed[id] = true;
        this.status[id] = 'failed';
        this.images[id] = null;
      }
    }
  },

  readyImage(id) {
    if (!this.images || !Object.prototype.hasOwnProperty.call(this.images, id)) return null;
    const cached = this.images[id];
    if (cached && !this.failed[id] && cached.complete && cached.naturalWidth > 0) {
      this.status[id] = 'ready';
      return cached;
    }
    this.load();
    const image = this.images[id];
    if (image && !this.failed[id] && image.complete && image.naturalWidth > 0) {
      this.status[id] = 'ready';
      return image;
    }
    return null;
  }
};

/* 직업별 플레이어 시트 로더 — 요청된 직업 시트만 늦게 불러온다. */
const PlayerSheet = {
  images: { default: null, archer: null, mage: null },
  failed: { default: false, archer: false, mage: false },

  forJob(job) {
    return job === 'archer' || job === 'mage' ? job : 'default';
  },

  /* 브라우저 Image가 없는 스모크 테스트 환경도 안전하게 건너뛴다 */
  load(job) {
    const type = this.forJob(job);
    if (typeof Image === 'undefined' || this.images[type] || this.failed[type]) return;
    try {
      const image = new Image();
      image.decoding = 'async';
      image.onerror = () => {
        this.failed[type] = true;
        this.images[type] = null;
      };
      this.images[type] = image;
      image.src = PLAYER_SHEET_CONFIG[type].path;
    } catch (e) {
      this.failed[type] = true;
      this.images[type] = null;
    }
  },

  /* 로드 완료 전·실패 시에는 기존 절차적 렌더러가 이어받는다 */
  readyImage(job) {
    const type = this.forJob(job);
    this.load(type);
    const image = this.images[type];
    return image && !this.failed[type] && image.complete && image.naturalWidth > 0 ? image : null;
  },

  hasReadyImage() {
    return Object.keys(PLAYER_SHEET_CONFIG).some(type => {
      const image = this.images[type];
      return image && !this.failed[type] && image.complete && image.naturalWidth > 0;
    });
  }
};

/* v37 — 등반(로프/사다리) 전용 시트 로더 — 요청된 직업 시트만 늦게 불러온다 */
const ClimbSheet = {
  images: { default: null, archer: null, mage: null },
  failed: { default: false, archer: false, mage: false },

  load(job) {
    const type = PlayerSheet.forJob(job);
    if (typeof Image === 'undefined' || this.images[type] || this.failed[type]) return;
    try {
      const image = new Image();
      image.decoding = 'async';
      image.onerror = () => { this.failed[type] = true; this.images[type] = null; };
      this.images[type] = image;
      image.src = CLIMB_SHEET_CONFIG[type].path;
    } catch (e) {
      this.failed[type] = true;
      this.images[type] = null;
    }
  },

  readyImage(job) {
    const type = PlayerSheet.forJob(job);
    this.load(type);
    const image = this.images[type];
    return image && !this.failed[type] && image.complete && image.naturalWidth > 0 ? image : null;
  }
};

/* 라테일풍 NPC 스프라이트 시트 로더 */
const NpcSheet = {
  images: { healer: null, shop: null },
  failed: { healer: false, shop: false },

  load() {
    if (typeof Image === 'undefined') return;
    for (const type of Object.keys(NPC_SHEET_CONFIG)) {
      if (this.images[type] || this.failed[type]) continue;
      try {
        const image = new Image();
        image.decoding = 'async';
        image.onerror = () => {
          this.failed[type] = true;
          this.images[type] = null;
        };
        this.images[type] = image;
        image.src = NPC_SHEET_CONFIG[type].path;
      } catch (e) {
        this.failed[type] = true;
        this.images[type] = null;
      }
    }
  },

  readyImage(type) {
    if (!NPC_SHEET_CONFIG[type]) return null;
    this.load();
    const image = this.images[type];
    return image && !this.failed[type] && image.complete && image.naturalWidth > 0 ? image : null;
  }
};

/* 라테일풍 은동이 스프라이트 시트 로더 */
const PetSheet = {
  image: null,
  failed: false,

  load() {
    if (typeof Image === 'undefined' || this.image || this.failed) return;
    try {
      const image = new Image();
      image.decoding = 'async';
      image.onerror = () => {
        this.failed = true;
        this.image = null;
      };
      this.image = image;
      image.src = PET_SHEET_CONFIG.eundong.path;
    } catch (e) {
      this.failed = true;
      this.image = null;
    }
  },

  readyImage() {
    const cached = this.image;
    if (cached && !this.failed && cached.complete && cached.naturalWidth > 0) return cached;
    this.load();
    const image = this.image;
    return image && !this.failed && image.complete && image.naturalWidth > 0 ? image : null;
  }
};

/* 라테일풍 몬스터·보스 스프라이트 시트 로더 */
const MobSheet = {
  images: {
    slime: null, mushroom: null, pig: null, star_sprite: null, crystal_golem: null,
    mist_crab: null, wraith_sailor: null, boss: null, boss2: null, boss3: null,
    cloud_spirit: null, sky_knight: null, clock_doll: null, clock_guard: null, boss4: null
  },
  failed: {
    slime: false, mushroom: false, pig: false, star_sprite: false, crystal_golem: false,
    mist_crab: false, wraith_sailor: false, boss: false, boss2: false, boss3: false,
    cloud_spirit: false, sky_knight: false, clock_doll: false, clock_guard: false, boss4: false
  },

  load() {
    if (typeof Image === 'undefined') return;
    for (const type of Object.keys(MOB_SHEET_CONFIG)) {
      if (this.images[type] || this.failed[type]) continue;
      try {
        const image = new Image();
        image.decoding = 'async';
        image.onerror = () => {
          this.failed[type] = true;
          this.images[type] = null;
        };
        this.images[type] = image;
        image.src = MOB_SHEET_CONFIG[type].path;
      } catch (e) {
        this.failed[type] = true;
        this.images[type] = null;
      }
    }
  },

  readyImage(type) {
    if (!MOB_SHEET_CONFIG[type]) return null;
    /* 몬스터는 매 프레임 수십 번 호출되므로 준비된 이미지는 바로 돌려준다. */
    const cached = this.images[type];
    if (cached && !this.failed[type] && cached.complete && cached.naturalWidth > 0) return cached;
    this.load();
    const image = this.images[type];
    return image && !this.failed[type] && image.complete && image.naturalWidth > 0 ? image : null;
  }
};

'use strict';
'use strict';
'use strict';
'use strict';
/* ============================================================
   v7 SD 도트 스프라이트 — 개발용 렌더 하네스
   (이 파일의 상단부가 art.js 로 그대로 들어갑니다)
   ============================================================ */

/* ---------- 1px 도트 스프라이트 래스터라이저 ---------- */
function sdTone(pal, nx, ny) {
  const k = nx * -0.55 + ny * -0.7;
  if (k > 0.40) return pal[3];
  if (k < -0.55) return pal[0];
  if (k < -0.12) return pal[1];
  return pal[2];
}
function sdToneS(pal, s) {
  if (s < -0.52) return pal[3];
  if (s > 0.78) return pal[0];
  if (s > 0.32) return pal[1];
  return pal[2];
}
function P4(a, b, c, d) { return [a, b, c, d]; }

function sdNew(w, h) {
  const S = {
    w: w, h: h,
    idx: new Array(w * h).fill(0),
    pal: ['rgba(0,0,0,0)'],
    palMap: { 'rgba(0,0,0,0)': 0 },
    ci(c) {
      let i = this.palMap[c];
      if (i === undefined) { i = this.pal.length; this.pal.push(c); this.palMap[c] = i; }
      return i;
    },
    bx0: 1e9, by0: 1e9, bx1: -1, by1: -1,
    dot(x, y, c) {
      x = Math.floor(x); y = Math.floor(y);
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      this.idx[y * this.w + x] = this.ci(c);
      if (x < this.bx0) this.bx0 = x;
      if (y < this.by0) this.by0 = y;
      if (x > this.bx1) this.bx1 = x;
      if (y > this.by1) this.by1 = y;
    },
    rect(x, y, w, h, c) {
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, c);
    },
    disc(cx, cy, rx, ry, fn) {
      const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
      const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
      const str = typeof fn === 'string';
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const nx = (x + 0.5 - cx) / rx, ny = (y + 0.5 - cy) / ry;
          if (nx * nx + ny * ny > 1) continue;
          this.dot(x, y, str ? fn : fn(nx, ny));
        }
      }
    },
    limb(x0, y0, r0, x1, y1, r1, fn) {
      const dx = x1 - x0, dy = y1 - y0;
      const len2 = dx * dx + dy * dy || 1;
      const len = Math.sqrt(len2);
      const rm = Math.max(r0, r1);
      const bx0 = Math.floor(Math.min(x0, x1) - rm), bx1 = Math.ceil(Math.max(x0, x1) + rm);
      const by0 = Math.floor(Math.min(y0, y1) - rm), by1 = Math.ceil(Math.max(y0, y1) + rm);
      const str = typeof fn === 'string';
      for (let y = by0; y <= by1; y++) {
        for (let x = bx0; x <= bx1; x++) {
          const px = x + 0.5 - x0, py = y + 0.5 - y0;
          let t = (px * dx + py * dy) / len2;
          t = t < 0 ? 0 : (t > 1 ? 1 : t);
          const ddx = px - dx * t, ddy = py - dy * t;
          const r = r0 + (r1 - r0) * t;
          const dist = Math.sqrt(ddx * ddx + ddy * ddy);
          if (dist > r) continue;
          const s = len > 0.001 ? (ddx * (-dy) + ddy * dx) / (len * r) : 0;
          this.dot(x, y, str ? fn : fn(t, s));
        }
      }
    },
    poly(pts, fn) {
      let minY = Infinity, maxY = -Infinity;
      for (let i = 0; i < pts.length; i++) {
        if (pts[i][1] < minY) minY = pts[i][1];
        if (pts[i][1] > maxY) maxY = pts[i][1];
      }
      const str = typeof fn === 'string';
      for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
        const sy = y + 0.5;
        const xs = [];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length];
          if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy)) {
            xs.push(a[0] + (sy - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
          }
        }
        if (xs.length < 2) continue;
        xs.sort((p, q) => p - q);
        for (let i = 0; i + 1 < xs.length; i += 2) {
          const xa = Math.round(xs[i]), xb = Math.round(xs[i + 1]);
          for (let x = xa; x < xb; x++) this.dot(x, y, str ? fn : fn(x + 0.5, y + 0.5));
        }
      }
    },
    /* 회전 사각형(칼날 등): 로컬 y0..y1, 반폭 w0..w1, 각도 ang */
    slabT(cx, cy, ang, y0, y1, w0, w1, fn) {
      const c = Math.cos(ang), s = Math.sin(ang);
      const P = (lx, ly) => [cx + lx * c - ly * s, cy + lx * s + ly * c];
      const pts = [P(-w0, y0), P(w0, y0), P(w1, y1), P(-w1, y1)];
      const str = typeof fn === 'string';
      this.poly(pts, (x, y) => {
        if (str) return fn;
        const dx = x - cx, dy = y - cy;
        const lx = dx * c + dy * s;
        const ly = -dx * s + dy * c;
        const tt = (ly - y0) / ((y1 - y0) || 1);
        return fn(lx, ly, tt);
      });
    },
    outline(color, outPx, inPx) {
      const W = this.w, H = this.h, idx = this.idx;
      const cc = this.ci(color);
      const m = new Array(W * H).fill(0);
      for (let i = 0; i < W * H; i++) if (idx[i]) m[i] = 1;
      let cur = m;
      for (let k = 0; k < outPx; k++) {
        const nx = cur.slice();
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const i = y * W + x;
            if (cur[i]) continue;
            if ((x > 0 && cur[i - 1]) || (x < W - 1 && cur[i + 1]) ||
                (y > 0 && cur[i - W]) || (y < H - 1 && cur[i + W])) nx[i] = 1;
          }
        }
        cur = nx;
      }
      for (let i = 0; i < W * H; i++) if (cur[i] && !m[i]) idx[i] = cc;
      if (inPx > 0) {
        const inner = [];
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const i = y * W + x;
            if (!m[i]) continue;
            if ((x > 0 && !m[i - 1]) || (x < W - 1 && !m[i + 1]) ||
                (y > 0 && !m[i - W]) || (y < H - 1 && !m[i + W])) inner.push(i);
          }
        }
        for (let k = 0; k < inner.length; k++) idx[inner[k]] = cc;
      }
      this.bx0 = Math.max(0, this.bx0 - outPx);
      this.by0 = Math.max(0, this.by0 - outPx);
      this.bx1 = Math.min(W - 1, this.bx1 + outPx);
      this.by1 = Math.min(H - 1, this.by1 + outPx);
    },
    blit(ctx, ox, oy) {
      const W = this.w, idx = this.idx, pal = this.pal;
      const y0 = Math.max(0, this.by0), y1 = Math.min(this.h - 1, this.by1);
      for (let y = y0; y <= y1; y++) {
        const row = y * W;
        let x = 0;
        while (x < W) {
          const c = idx[row + x];
          if (c === 0) { x++; continue; }
          let x2 = x + 1;
          while (x2 < W && idx[row + x2] === c) x2++;
          ctx.fillStyle = pal[c];
          ctx.fillRect(ox + x, oy + y, x2 - x, 1);
          x = x2;
        }
      }
    }
  };
  return S;
}

/* 달걀형(턱이 좁은) 얼굴 외곽선 */
function sdOvalPts(cx, cy, rx, ry, n, taper) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const sx = Math.cos(a), sy = Math.sin(a);
    const k = 1 - taper * Math.max(0, sy);
    pts.push([cx + rx * sx * k, cy + ry * sy]);
  }
  return pts;
}

/* ---------- 팔레트 ---------- */
const SDC = {
  skin: P4('#c98a63', '#e8b78c', '#ffd9b4', '#fff0da'),
  skin2: P4('#b87b56', '#d8a077', '#f0c39a', '#ffe3c4'),
  hair: P4('#2b1308', '#41210f', '#5e3418', '#91603a'),
  hairMari: P4('#3a2214', '#573420', '#7b4d2c', '#a97a4e'),
  hairDeok: P4('#17110d', '#26201a', '#3a3029', '#5d5047'),
  shirt: P4('#145a33', '#1e7a46', '#2fa562', '#63d191'),
  collar: P4('#cbc2a9', '#e8e1cb', '#faf6e8', '#ffffff'),
  pants: P4('#1b2338', '#2b3757', '#3f507c', '#5a6ca3'),
  pantsB: P4('#131a2b', '#202a43', '#2f3d60', '#44548a'),
  boot: P4('#3b2410', '#5f3a1c', '#8a5a2e', '#b17f4a'),
  bootB: P4('#2a1a0b', '#472a13', '#6a4423', '#8e6236'),
  belt: P4('#2f1d0c', '#4a3018', '#6b4a26', '#8f6838'),
  gold: P4('#8f6410', '#c99a20', '#f0cf62', '#fff6b8'),
  steel: P4('#5b6f8a', '#8fa6c0', '#c7d8ea', '#f4fbff'),
  red: P4('#6d1a12', '#96271a', '#c8402c', '#ef6a45'),
  purple: P4('#2e1f52', '#47306f', '#6a4aa8', '#a888e8'),
  green: P4('#1f4e3c', '#2f7a5c', '#4a9d7f', '#8fe0b8'),
  sage: P4('#33553f', '#4d7a5c', '#6f9e7a', '#a8cfa8'),
  cream: P4('#c9c0a3', '#e6ddc2', '#f7f1dc', '#ffffff'),
  leather: P4('#3a2114', '#5c3720', '#7d4e2c', '#a06c42'),
  wood: P4('#4a3018', '#6d4623', '#8f5f30', '#b88450'),
  petFur: P4('#c7a77b', '#e8c79a', '#f7e7c6', '#fff6e2'),
  petFurShade: P4('#b9976b', '#d4b17e', '#e8c79a', '#f5e2bd'),
  petBrown: P4('#59351e', '#80502b', '#ad713d', '#d29658'),
  petEar: P4('#91643b', '#b78957', '#d3a476', '#e8c79a'),
  petEarInner: P4('#ad6f57', '#d18b6d', '#f2ad8b', '#ffd0aa'),
  petEyePatch: P4('#b78a5b', '#d0a272', '#e4c294', '#f4dfb8'),
  petShirt: P4('#536078', '#818ba4', '#bbc4d6', '#f1eee0'),
  petStripeRed: P4('#9d3a32', '#d45642', '#f17a5d', '#ffc09a'),
  petStripeGold: P4('#9a6a20', '#d19a2e', '#f2cb4f', '#fff0a4'),
  petStripeBlue: P4('#23677b', '#328da2', '#50bed0', '#a4eced'),
  petStripeGreen: P4('#3b723d', '#58a24d', '#83cb67', '#c8ef9a'),
  petScarf: P4('#762b2d', '#b43c40', '#e35c57', '#ffb6a1'),
  petGold: P4('#875c13', '#be8e24', '#edd15a', '#fff4b0'),
  dark: '#241610'
};

/* ============================================================
   무기 — 1px 도트, 손 위치에서 theta 방향으로
   ============================================================ */
function sd_weaponStyle(id) {
  const W = function (blade, hi, sh, guard, guardHi, grip, gripHi, len, kind) {
    return { blade: blade, bladeHi: hi, bladeSh: sh, guard: guard, guardHi: guardHi,
             grip: grip, gripHi: gripHi, len: len, kind: kind };
  };
  switch (id) {
    case 'wood_sword':
      return W('#d8ac70', '#f0d2a0', '#a87c46', '#8a5a2b', '#b8834a', '#5f3a1c', '#8a5c33', 15, 'wood');
    case 'steel_sword':
      return W('#eef6ff', '#ffffff', '#93b6d6', '#c9a24a', '#f0d88a', '#4a2f1a', '#6f4a2a', 23, 'steel');
    case 'flame_sword':
      return W('#ffd9a0', '#fff3c0', '#e0662e', '#7a2a1a', '#c25a2e', '#3a1a12', '#5a2a1c', 27, 'flame');
    case 'pearl_sword':
      return W('#f6ffff', '#ffffff', '#a6d8ea', '#c9a24a', '#ffe9a8', '#2f5f6a', '#5aa0ae', 25, 'pearl');
    case 'starlight_sword':
      return W('#dfe8ff', '#ffffff', '#8fa4e0', '#6f7ac8', '#c8d4ff', '#2b2f5a', '#4a5290', 29, 'star');
    default:
      return W('#dcebf9', '#ffffff', '#94b8da', '#c9a24a', '#e8c877', '#6b3b1f', '#8a5230', 18, 'plain');
  }
}

function sd_weapon(S, id, hx, hy, theta, t, enhLv) {
  const w = sd_weaponStyle(id);
  const ang = theta + Math.PI / 2;
  const L = w.len * 1.45;
  const glow = 0.5 + 0.5 * Math.sin(t * 6);

  /* 로컬 좌표 → 화면: u = 로컬 +x(날 옆), v = 칼날 방향(로컬 -y, 위) */
  const ux = Math.cos(ang), uy = Math.sin(ang);
  const vx = Math.sin(ang), vy = -Math.cos(ang);
  const pt = (d, s) => [hx + vx * d + ux * s, hy + vy * d + uy * s];

  /* 손잡이 */
  S.slabT(hx, hy, ang, -1.5, 6.5, 2.3, 2.3, (lx, ly) => {
    if (lx < -0.8) return w.gripHi;
    if (lx > 0.9) return w.grip;
    return w.gripHi;
  });
  for (let i = 0; i < 3; i++) {
    S.slabT(hx, hy, ang, 0.2 + i * 2.1, 0.9 + i * 2.1, 2.5, 2.5, 'rgba(20,12,6,0.5)');
  }
  /* 폼멜 */
  {
    const p0 = pt(-7.4, 0);
    S.disc(p0[0], p0[1], 2.4, 2.4, (nx, ny) => sdTone([w.grip, w.guard, w.guardHi, '#fff6c8'], nx, ny));
  }

  /* 가드 */
  const gw = (w.kind === 'flame' || w.kind === 'star') ? 6.4 : (w.kind === 'steel' ? 5.4 : 4.2);
  S.slabT(hx, hy, ang, -2.6, -0.6, gw, gw * 0.86, (lx, ly) => {
    if (ly < -2.1) return w.guardHi;
    return lx < 0 ? w.guardHi : w.guard;
  });
  if (w.kind === 'star' || w.kind === 'pearl' || w.kind === 'flame') {
    const g1 = pt(-1.6, -gw), g2 = pt(-1.6, gw);
    S.disc(g1[0], g1[1], 2.0, 2.0, w.kind === 'flame' ? '#c25a2e' : '#e8fbff');
    S.disc(g2[0], g2[1], 2.0, 2.0, w.kind === 'flame' ? '#c25a2e' : '#e8fbff');
  }

  /* 날 */
  const bw = w.kind === 'flame' ? 4.2 : (w.kind === 'steel' ? 3.2 : (w.kind === 'star' ? 3.0 : 2.6));
  S.slabT(hx, hy, ang, -2.4, -L, bw, bw * 0.55, (lx) => {
    if (lx < -bw * 0.42) return w.bladeHi;
    if (lx > bw * 0.25) return w.bladeSh;
    return w.blade;
  });
  /* 날 끝 */
  {
    const tip = pt(L + 3.2, 0), base = pt(L - 1, bw * 0.6), base2 = pt(L - 1, -bw * 0.6);
    S.poly([base2, tip, base], (x, y) => {
      const dx = x - hx, dy = y - hy;
      const s = dx * ux + dy * uy;
      return s > 0.4 ? w.bladeSh : w.bladeHi;
    });
  }

  /* 종류별 장식 */
  if (w.kind === 'flame') {
    for (let i = 0; i < 7; i++) {
      const f = Math.sin(t * 12 + i * 1.7) * 0.5 + 0.5;
      const d = 3.5 + i * (L - 5) / 7;
      const a = pt(d, -(bw + 0.4 + f * 0.9));
      const b = pt(d, bw + 0.4 + f * 0.9);
      S.disc(a[0], a[1], 1.2 + f * 0.6, 1.9 + f * 0.5, i % 2 ? 'rgba(255,160,60,0.85)' : 'rgba(255,214,120,0.8)');
      S.disc(b[0], b[1], 1.0 + f * 0.5, 1.6 + f * 0.5, 'rgba(255,130,44,0.7)');
    }
    S.slabT(hx, hy, ang, -4.5, -L + 2, 0.7, 0.5, 'rgba(255,238,150,0.6)');
    for (let i = 0; i < 3; i++) {
      const a = t * 3 + i * 2.1;
      const q = pt(L + 2 + Math.abs(Math.sin(a)) * 3, Math.cos(a) * 1.6);
      S.dot(q[0], q[1], 'rgba(255,220,150,0.85)');
    }
  } else if (w.kind === 'star') {
    const sp = Math.sin(t * 5) * 0.5 + 0.5;
    S.slabT(hx, hy, ang, -5, -L + 2, 0.6, 0.5, 'rgba(240,246,255,0.75)');
    for (let i = 0; i < 4; i++) {
      const d = 6 + ((i * 7 + t * 22) % (L - 8));
      const q = pt(d, i % 2 ? 1.2 : -1.2);
      S.dot(q[0], q[1], '#ffffff');
      if (sp > 0.4) S.dot(q[0], q[1] - 1, '#dfe8ff');
    }
  } else if (w.kind === 'pearl') {
    for (let i = 0; i < 3; i++) {
      const q = pt(6 + i * (L - 9) / 3, -1.4);
      S.disc(q[0], q[1], 1.4, 1.4, i % 2 ? 'rgba(190,245,255,0.8)' : '#ffffff');
    }
    S.slabT(hx, hy, ang, -4, -L + 2, 0.55, 0.45, 'rgba(210,250,255,0.6)');
  } else if (w.kind === 'steel') {
    S.slabT(hx, hy, ang, -4, -L + 2, 0.6, 0.5, 'rgba(150,185,215,0.85)');
  } else if (w.kind === 'wood') {
    for (let i = 0; i < 4; i++) {
      S.slabT(hx, hy, ang, -4 - i * 3.6, -5.6 - i * 3.6, 1.2, 1.2, 'rgba(120,80,40,0.4)');
    }
  }

  /* +5 강화 광채 */
  if (enhLv >= 5) {
    const mid = pt(L * 0.55, 0);
    const n = 3 + Math.floor(glow * 3);
    for (let i = 0; i < n; i++) {
      const a = t * 2.2 + i * (Math.PI * 2 / n);
      const rr = 6 + ((i * 3.7 + t * 9) % 5);
      S.dot(mid[0] + Math.cos(a) * rr, mid[1] + Math.sin(a) * rr,
        enhLv >= 7 ? 'rgba(255,244,190,0.9)' : 'rgba(190,220,255,0.85)');
    }
  }
}

/* ============================================================
   모자 — 머리 중심 hc 기준
   ============================================================ */
function sd_hat(S, id, hc, t) {
  if (!id) return;
  const hx = hc.x, hy = hc.y;
  const tw = Math.sin((t || 0) * 4) * 0.5 + 0.5;
  if (id === 'maple_hat') {
    // 단풍잎 모자
    const leaf = (cx, cy, s, c1, c2) => {
      S.disc(cx, cy, 5.4 * s, 4.4 * s, (nx, ny) => sdTone(c1, nx, ny));
      S.poly([[cx - 7 * s, cy + 1 * s], [cx - 3 * s, cy - 3.5 * s], [cx - 1 * s, cy + 2 * s]], c2);
      S.poly([[cx + 7 * s, cy + 1 * s], [cx + 3 * s, cy - 3.5 * s], [cx + 1 * s, cy + 2 * s]], c2);
      S.poly([[cx, cy - 4.6 * s], [cx - 2.4 * s, cy + 1.4 * s], [cx + 2.4 * s, cy + 1.4 * s]], c2);
    };
    leaf(hx, hy - 9.6, 1.15, ['#6d1a12', '#8d2418', '#c8402c', '#f0714a'], '#a82f22');
    // 잎맥
    S.slabT(hx, hy - 4.4, Math.PI, -4.6, 0, 0.6, 0.5, '#f0714a');
    S.limb(hx - 6.6, hy - 9.4, 0.8, hx - 2.4, hy - 10.6, 0.7, '#e0562f');
    S.limb(hx + 6.6, hy - 9.4, 0.8, hx + 2.4, hy - 10.6, 0.7, '#e0562f');
    // 잎자루 + 머리끈
    S.rect(hx - 1, hy - 5.2, 2, 2.6, '#7d4a1e');
    S.disc(hx, hy - 5.6, 3.4, 2.4, (nx, ny) => sdTone(SDC.wood, nx, ny));
  } else if (id === 'mush_hat') {
    // 버섯 모자
    S.disc(hx, hy - 6.2, 14.6, 9.2, (nx, ny) => {
      if (ny > 0.55) return '#8f4410';
      if (nx < -0.3) return ny < -0.3 ? '#ffc27a' : '#f29a44';
      if (nx > 0.35) return '#c9661e';
      return '#e07a2a';
    });
    S.rect(hx - 14, hy - 1.6, 28, 2.4, '#8f4410');
    S.rect(hx - 14, hy - 2.2, 28, 1.2, '#f6e3b8');
    // 흰 점
    const spots = [[-8, -7, 2.2], [-1.5, -10, 2.6], [6, -8, 2.0], [10, -3, 1.7], [-11, -2.5, 1.6]];
    for (let i = 0; i < spots.length; i++) {
      S.disc(hx + spots[i][0], hy + spots[i][1], spots[i][2], spots[i][2] * 0.9, '#fff6e2');
    }
    // 그늘
    S.rect(hx - 12, hy - 1.4, 24, 0.8, 'rgba(60,26,6,0.35)');
  } else if (id === 'king_crown') {
    S.poly([[hx - 11, hy - 8], [hx - 11, hy - 16], [hx - 6, hy - 11], [hx, hy - 18],
            [hx + 6, hy - 11], [hx + 11, hy - 16], [hx + 11, hy - 8]], (x, y) => {
      const u = (x - hx) / 11;
      return sdTone(SDC.gold, u * 0.8, -0.6);
    });
    S.rect(hx - 11, hy - 8.5, 22, 3.4, '#f2c53c');
    S.rect(hx - 11, hy - 8.5, 22, 1.2, '#ffe98a');
    S.rect(hx - 11, hy - 5.6, 22, 0.9, '#8f6410');
    S.disc(hx - 5.6, hy - 6.8, 1.7, 1.7, '#ff5a6e');
    S.disc(hx + 5.6, hy - 6.8, 1.7, 1.7, '#5cd0ff');
    S.disc(hx, hy - 6.8, 1.6, 1.6, '#8bff9e');
    S.disc(hx, hy - 18.6, 1.5, 1.5, tw > 0.5 ? '#ffffff' : '#fff0a8');
  } else if (id === 'star_crown') {
    S.poly([[hx - 11, hy - 8], [hx - 10, hy - 15], [hx - 5.5, hy - 11], [hx, hy - 18],
            [hx + 5.5, hy - 11], [hx + 10, hy - 15], [hx + 11, hy - 8]], (x, y) => {
      const u = (x - hx) / 11;
      return sdTone(['#3f4780', '#6f7ac8', '#a8b6ee', '#eef4ff'], u * 0.8, -0.5);
    });
    S.rect(hx - 11, hy - 8.5, 22, 3.2, '#7f8bd8');
    S.rect(hx - 11, hy - 8.5, 22, 1.1, '#dfe8ff');
    S.rect(hx - 11, hy - 5.8, 22, 0.9, '#3f4780');
    // 별 장식
    const star = (cx, cy, r) => {
      S.dot(cx, cy - r, '#ffffff'); S.dot(cx, cy + r, '#ffffff');
      S.dot(cx - r, cy, '#ffffff'); S.dot(cx + r, cy, '#ffffff');
      S.rect(cx - 1, cy - 1, 2, 2, '#ffffff');
      S.dot(cx - r * 0.6, cy - r * 0.6, '#cfe4ff');
      S.dot(cx + r * 0.6, cy + r * 0.6, '#cfe4ff');
    };
    star(hx - 5.5, hy - 6.8, 2.2);
    star(hx + 5.5, hy - 6.8, 2.2);
    star(hx, hy - 19.5, 2.6 + tw);
  } else if (id === 'guardian_hat') {
    // 짙은 청록 두건 + 단풍잎 + 진주
    S.disc(hx, hy - 6.6, 13.4, 8.8, (nx, ny) => {
      if (nx < -0.35) return ny < -0.2 ? '#43a08e' : '#2f7a6e';
      if (nx > 0.4) return '#1f4e4a';
      return '#2f7a6e';
    });
    S.rect(hx - 13.2, hy - 1.6, 26.4, 2.2, '#1f4e4a');
    S.rect(hx - 12.8, hy - 1.6, 25.6, 0.9, '#6fcbb4');
    // 옆으로 늘어진 천
    const fl = Math.sin((t || 0) * 2) * 1.4;
    S.poly([[hx - 13, hy - 1], [hx - 16, hy + 4 + fl], [hx - 13.4, hy + 5 + fl], [hx - 10.5, hy + 0.5]], '#2a6a60');
    S.poly([[hx + 9, hy - 1], [hx + 13, hy + 3 - fl], [hx + 11, hy + 4.2 - fl], [hx + 7.6, hy + 0.5]], '#2a6a60');
    // 단풍잎 장식
    S.disc(hx + 1, hy - 14.6, 4.2, 3.4, (nx, ny) => sdTone(['#6d1a12', '#8d2418', '#c8402c', '#f0714a'], nx, ny));
    S.poly([[hx - 5, hy - 13.6], [hx - 2, hy - 16], [hx - 1.6, hy - 12.8]], '#a82f22');
    S.poly([[hx + 5, hy - 13.6], [hx + 2.4, hy - 16], [hx + 2, hy - 12.8]], '#a82f22');
    // 이마의 진주
    const gl = Math.sin((t || 0) * 3.4) * 0.5 + 0.5;
    S.disc(hx, hy - 3.6, 2.0, 2.0, '#ffffff');
    S.disc(hx + 0.2, hy - 3.8, 1.1, 1.1, gl > 0.5 ? '#d8f8ff' : '#a8e8f8');
  }
}

/* ============================================================
   플레이어 스프라이트
   ============================================================ */
function sd_player(p, t) {
  const S = sdNew(120, 94);

  const art = (typeof Art !== 'undefined') ? Art : null;

  const walking = p.onGround && Math.abs(p.vx || 0) > 24 && !p.climbing;
  const airborne = !p.onGround && !p.climbing;
  const climbing = !!p.climbing;
  const ph = (p.walkPhase || 0) * 3.2;

  const SK = SDC.skin;
  const HR = SDC.hair;

  /* --- 자세 --- */
  let bob = 0, lean = 0, armAng = 1.26, armExt = 0;
  let legF = 0, legB = 0, liftF = 0, liftB = 0;
  let headTilt = 0, guitar = false;

  if (walking) {
    const sw = Math.sin(ph);
    legF = sw; legB = -sw;
    liftF = Math.max(0, sw) * 3.0;
    liftB = Math.max(0, -sw) * 3.0;
    bob = -Math.abs(Math.cos(ph)) * 1.3;
    armAng = 1.26 + Math.sin(ph + Math.PI) * 0.3;
    lean = 1.1;
  } else if (airborne) {
    const rising = (p.vy || 0) < 0;
    legF = 1.0; legB = -1.0;
    liftF = rising ? 5 : 2.4; liftB = rising ? 3.4 : 1.5;
    armAng = rising ? 0.4 : 1.55;
    lean = rising ? -1.4 : 1.8;
  } else if (!climbing) {
    bob = Math.round(Math.sin(t * 2.1) * 2) / 2;
    armAng = 1.26 + Math.sin(t * 2.1) * 0.05;
  }
  if (p.guitarTimer > 0) { guitar = true; armAng = 1.42; }

  /* --- 공격 자세 --- */
  const dur = p.attackKind === 'skill' ? 0.34 : (p.attackStep === 3 ? 0.30 : 0.24);
  const attacking = p.attackTimer > 0;
  let pr = 0, eased = 0, step = 1, skill = false, thrust = 0;
  let trailA0 = 0, trailA1 = 0, trailR = 44, trailW = 7, trailCol = null;
  if (attacking) {
    pr = Math.min(1, Math.max(0, 1 - p.attackTimer / dur));
    eased = 1 - Math.pow(1 - pr, 2.4);
    step = p.attackKind === 'skill' ? 0 : (p.attackStep || 1);
    skill = p.attackKind === 'skill';
    if (skill) {
      const wind = Math.min(1, pr / 0.35);
      const strike = Math.max(0, (pr - 0.35) / 0.65);
      const se = 1 - Math.pow(1 - strike, 2.2);
      armAng = (1.26 + (-2.05 - 1.26) * wind) + (1.15 - (1.26 + (-2.05 - 1.26) * wind)) * se;
      lean = 0.5 + se * 1.4;
      legF = 1.5; legB = -1.3;
      trailA0 = -1.75; trailA1 = -1.75 + (0.55 + 1.75) * se;
      trailR = 46; trailW = 13;
      trailCol = ['rgba(225,250,255,0.9)', 'rgba(120,215,255,0.55)', 'rgba(255,220,130,0.32)'];
    } else if (step === 3) {
      armAng = 0.9 + (0.02 - 0.9) * eased;
      lean = 0.6 + eased * 2.4;
      thrust = eased * 2.4;
      legF = 2.2 * eased + 0.5; legB = -1.9;
      liftB = 0.9 * eased;
      trailA0 = -2.0; trailA1 = -2.0 + (0.55 + 2.0) * eased;
      trailR = 40; trailW = 11;
      trailCol = ['rgba(255,246,190,0.95)', 'rgba(255,140,60,0.62)', 'rgba(255,60,40,0.34)'];
    } else if (step === 2) {
      armAng = 1.26 + (-2.45 - 1.26) * eased;
      lean = 0.4 + Math.sin(pr * Math.PI) * 0.9;
      legF = 0.8; legB = -1.0;
      trailA0 = 0.95; trailA1 = 0.95 + (-1.55 - 0.95) * eased;
      trailR = 34; trailW = 9;
      trailCol = ['rgba(255,248,210,0.95)', 'rgba(255,200,70,0.62)', 'rgba(255,150,40,0.32)'];
    } else {
      armAng = -2.2 + (0.95 + 2.2) * eased;
      lean = 0.5 + eased * 1.2;
      legF = 1.4; legB = -1.3;
      trailA0 = -1.5; trailA1 = -1.5 + (0.5 + 1.5) * eased;
      trailR = 34; trailW = 8;
      trailCol = ['rgba(232,250,255,0.95)', 'rgba(130,205,255,0.6)', 'rgba(80,160,255,0.32)'];
    }
  }

  /* --- 관절 --- */
  const cx = 60;
  const gY = 84;
  const hipY = 58 + bob;
  const shY = 43 + bob;
  const neckY = 38 + bob;
  const hc = { x: cx + lean * 0.85 + headTilt, y: 27 + bob * 0.8 };
  const lsX = cx - 11 + lean * 0.55, rsX = cx + 11 + lean * 0.55;
  const hipL = { x: cx - 5.5 + lean * 0.12, y: hipY };
  const hipR = { x: cx + 5.5 + lean * 0.12, y: hipY };
  const footL = { x: hipL.x + legB * 3.8, y: gY - 1 - liftB };
  const footR = { x: hipR.x + legF * 3.8, y: gY - 1 - liftF };

  const job = p.job;
  const wstId = p.equip && p.equip.weapon;
  const hatId = p.equip && p.equip.hat;
  const enhLv = (p.enhLevel && wstId) ? p.enhLevel(wstId) : 0;

  /* ================= 사다리(뒷모습) ================= */
  if (climbing) {
    const ph2 = Math.sin((p.walkPhase || 0) * 3.2);
    const up = Math.max(0, ph2), dn = Math.max(0, -ph2);
    const bodyBob = Math.sin(t * 3) * 0.6;
    const hy = 27 + bodyBob;
    S.poly([[cx - 11.4, shY], [cx + 11.4, shY], [cx + 9.4, hipY + 3], [cx - 9.4, hipY + 3]], (x, y) => {
      const u = (x - cx) / 11.4;
      return sdTone(job === 'mage' ? SDC.purple : (job === 'warrior' ? SDC.red : SDC.shirt), u * 0.55, 0.3);
    });
    S.limb(hipL.x, hipY - 1, 4.8, hipL.x, 76 - up * 3.4, 3.8, (tt, ss) => sdToneS(SDC.pantsB, ss));
    S.limb(hipR.x, hipY - 1, 4.8, hipR.x, 76 - dn * 3.4, 3.8, (tt, ss) => sdToneS(SDC.pants, ss));
    S.disc(hipL.x - 0.6, 78 - up * 3.4, 4.4, 3.0, (nx, ny) => sdTone(SDC.bootB, nx, ny));
    S.disc(hipR.x + 0.6, 78 - dn * 3.4, 4.4, 3.0, (nx, ny) => sdTone(SDC.boot, nx, ny));
    S.limb(lsX, shY + 2, 3.8, lsX - 3, 47 - up * 5.5, 3.0, (tt, ss) => sdToneS(SDC.shirt, ss));
    S.limb(rsX, shY + 2, 3.8, rsX + 3, 47 - dn * 5.5, 3.0, (tt, ss) => sdToneS(SDC.shirt, ss));
    S.disc(lsX - 3, 46 - up * 5.5, 3.4, 3.2, (nx, ny) => sdTone(SK, nx, ny));
    S.disc(rsX + 3, 46 - dn * 5.5, 3.4, 3.2, (nx, ny) => sdTone(SK, nx, ny));
    // 뒤통수
    S.poly(sdOvalPts(cx, hy - 0.6, 15, 14.4, 30, 0.06), (nx, ny) => sdTone(HR, nx, ny));
    S.rect(cx - 3.8, hy + 11, 7.6, 4, SDC.skin[1]);
    S.limb(cx - 6.4, hy - 11, 1.2, cx - 4.6, hy + 4, 1.2, 'rgba(30,14,6,0.45)');
    S.limb(cx + 5.8, hy - 11, 1.2, cx + 4, hy + 4, 1.2, 'rgba(30,14,6,0.35)');
    S.poly(sdOvalPts(cx - 2, hy - 6.5, 7.5, 5, 18, 0.2), 'rgba(170,120,80,0.28)');
    if (wstId) {
      const ws = sd_weaponStyle(wstId);
      const ax = cx + 2, ay = shY + 14;
      S.slabT(ax, ay, 2.45, -4, -ws.len * 1.55, 3.4, 2.4, (lx) => (lx < 0 ? ws.bladeHi : ws.blade));
      S.slabT(ax, ay, 2.45, -2.8, 0.6, 6.4, 5.4, ws.guard);
      S.slabT(ax, ay, 2.45, 0, 7.4, 2.5, 2.5, ws.grip);
    }
    sd_hat(S, hatId, { x: cx, y: hy }, t);
    S.outline(SDC.dark, 1, 1);
    S.meta = { cx: cx, handX: rsX, handY: 47, attacking: false };
    return S;
  }

  /* ================= 망토 / 스카프 (뒤 레이어) ================= */
  const capeCol = job === 'warrior' ? SDC.red : (job === 'archer' ? SDC.green : SDC.purple);
  const flutter = walking ? Math.sin(ph + 0.9) * 1.8 : (airborne ? 4.5 : Math.sin(t * 1.7) * 0.9);
  if (job === 'warrior' || job === 'archer') {
    S.poly([
      [cx - 12 + lean * 0.4, shY - 2], [cx + 3 + lean * 0.4, shY - 2],
      [cx + 5 - flutter * 0.4, hipY + 15], [cx - 3 - flutter, hipY + 21 + flutter * 0.6],
      [cx - 16 - flutter * 1.2, hipY + 14 + flutter * 0.4], [cx - 15, shY + 2]
    ], (x, y) => {
      const u = (x - (cx - 6)) / 13;
      const v = (y - shY) / 36;
      return sdTone(capeCol, u * 0.9, (v - 0.5) * 1.4);
    });
    S.poly([
      [cx - 12.8 + lean * 0.4, shY + 2.4], [cx - 6.4, shY + 2.4],
      [cx - 7.6 - flutter * 0.6, hipY + 14], [cx - 14 - flutter, hipY + 12]
    ], 'rgba(50,16,10,0.3)');
  } else {
    S.poly([
      [cx - 5.6, neckY + 1], [cx + 5.6, neckY + 1.4],
      [cx - 1 - flutter * 1.4, neckY + 11 + flutter * 0.5],
      [cx - 11 - flutter * 2.2, neckY + 9 + flutter * 0.9],
      [cx - 10, neckY + 3]
    ], (x, y) => {
      const u = (x - (cx - 5)) / 6.5;
      return sdTone(SDC.green, u * 0.9, 0.2);
    });
  }

  /* ================= 뒤쪽 팔 ================= */
  const armLen = 15 + armExt;
  const handBack = {
    x: lsX + Math.cos(armAng * 0.92 + 0.45) * (armLen - 1.2),
    y: shY + 2 + Math.sin(armAng * 0.92 + 0.45) * (armLen - 1.2)
  };
  {
    const sx0 = lsX, sy0 = shY + 2;
    const dx = handBack.x - sx0, dy = handBack.y - sy0;
    const ex = sx0 + dx * 0.5 - 1.8, ey = sy0 + dy * 0.5;
    const sleeveC = [SDC.shirt[0], SDC.shirt[1], '#24764a', '#3f9e63'];
    S.limb(sx0, sy0, 4.2, ex, ey, 3.6, (tt, ss) => sdToneS(sleeveC, ss));
    S.limb(ex, ey, 3.4, handBack.x, handBack.y, 2.8, (tt, ss) => (tt < 0.42 ? sdToneS(sleeveC, ss) : sdToneS(SDC.skin2, ss)));
    S.disc(handBack.x, handBack.y, 3.5, 3.5, (nx, ny) => sdTone(SDC.skin2, nx, ny));
  }

  /* ================= 다리 ================= */
  const drawLeg = (hip, foot, front) => {
    const kx = (hip.x + foot.x) / 2 + 1.3, ky = (hip.y + foot.y) / 2 - 0.4;
    const pantsC = front ? SDC.pants : SDC.pantsB;
    S.limb(hip.x, hip.y - 2, 5.0, kx, ky, 4.3, (tt, ss) => sdToneS(pantsC, ss));
    S.limb(kx, ky, 4.2, foot.x, foot.y - 7, 3.4, (tt, ss) => sdToneS(pantsC, ss));
    // 부츠
    const bootC = front ? SDC.boot : SDC.bootB;
    S.disc(foot.x, foot.y - 4.6, 4.4, 4.4, (nx, ny) => sdTone(bootC, nx, ny));
    S.poly([[foot.x - 4.6, foot.y - 5.2], [foot.x + 4.4, foot.y - 5.2],
            [foot.x + 6.8, foot.y - 2.4], [foot.x + 6.6, foot.y + 0.4], [foot.x - 4.6, foot.y + 0.4]],
      (x, y) => sdTone(bootC, ((x - foot.x) / 6) * 0.75, ((y - (foot.y - 5)) / 5 - 0.4) * 1.2));
    S.disc(foot.x + 6.0, foot.y - 0.8, 1.6, 1.4, (nx, ny) => sdTone(bootC, nx, ny));
    S.rect(foot.x - 4.8, foot.y - 0.2, 12.2, 1.0, 'rgba(26,14,6,0.6)');
    // 부츠 윗단
    S.rect(foot.x - 4.4, foot.y - 8.0, 8.8, 1.4, front ? '#b17f4a' : '#8e6236');
  };
  drawLeg(hipL, footL, false);

  /* ================= 몸통 ================= */
  const torsoFn = (x, y) => {
    const u = (x - (cx + lean * 0.4)) / 12;
    const v = (y - shY) / 16;
    return sdTone(SDC.shirt, u * 0.95, (v - 0.45) * 1.1);
  };
  S.poly([
    [cx - 12 + lean * 0.55, shY + 0.4], [cx + 12 + lean * 0.55, shY + 0.4],
    [cx + 10, hipY + 0.5], [cx - 10, hipY + 0.5]
  ], torsoFn);
  S.disc(cx - 10 + lean * 0.55, shY + 2.4, 4.6, 4.0, torsoFn);
  S.disc(cx + 10 + lean * 0.55, shY + 2.4, 4.6, 4.0, torsoFn);
  S.poly([[cx + 3.4, shY + 1], [cx + 11.6 + lean * 0.4, shY + 0.6], [cx + 9.6, hipY + 0.5], [cx + 3.8, hipY + 0.5]], 'rgba(10,52,30,0.2)');
  // 칼라 (크림 V넥)
  S.poly([[cx - 5.4 + lean * 0.5, shY - 1.2], [cx + 5.6 + lean * 0.5, shY - 1.4],
          [cx + 1.2 + lean * 0.4, shY + 5.0], [cx - 1.2 + lean * 0.4, shY + 4.8]], (x, y) => {
    const u = (x - cx) / 5.5;
    return sdTone(SDC.collar, u * 0.9, -0.35);
  });
  S.limb(cx - 1.4 + lean * 0.4, shY + 4.8, 0.8, cx + 1.4 + lean * 0.4, shY + 5.0, 0.8, 'rgba(150,140,110,0.4)');

  /* 직업별 상체 장식 */
  if (job === 'warrior') {
    S.poly([[cx - 9.4 + lean * 0.5, shY + 1.2], [cx + 9.4 + lean * 0.5, shY + 1.0],
            [cx + 7.8, hipY - 2.6], [cx - 8, hipY - 2.6]], (x, y) => {
      const u = (x - cx) / 9.4;
      return sdTone(SDC.steel, u * 0.95, -0.2);
    });
    S.poly([[cx - 9.4 + lean * 0.5, shY + 1.2], [cx + 9.4 + lean * 0.5, shY + 1.0], [cx + 8.6, shY + 3.4], [cx - 8.6, shY + 3.4]], 'rgba(255,255,255,0.3)');
    S.poly([[cx + lean * 0.4, hipY - 9], [cx + 4.2 + lean * 0.4, hipY - 5.6], [cx + lean * 0.4, hipY - 2.6], [cx - 4.2 + lean * 0.4, hipY - 5.6]], (x, y) => {
      const u = (x - cx) / 4.2;
      return sdTone([SDC.gold[0], SDC.gold[1], '#d24a2c', '#ffb060'], u * 0.8, 0.2);
    });
    S.disc(cx - 11 + lean * 0.5, shY + 2, 5.6, 4.6, (nx, ny) => sdTone(SDC.steel, nx, ny));
    S.disc(cx + 11 + lean * 0.5, shY + 2, 5.6, 4.6, (nx, ny) => sdTone(SDC.steel, nx, ny));
    S.dot(cx + 12.8 + lean * 0.5, shY - 0.4, '#ffffff');
  } else if (job === 'archer') {
    S.slabT(cx + lean * 0.4, shY + 2, 0.72, 0, 18, 2.1, 1.7, (lx) => (lx < 0 ? '#a06c42' : '#6b4324'));
    S.disc(cx + 3 + lean * 0.4, shY + 10.4, 2.3, 2.3, SDC.gold[2]);
    S.slabT(cx - 10.4, shY + 5, -0.42, 0, 15, 3.6, 3.2, (lx) => (lx < 0 ? '#a06c42' : '#6b4324'));
    for (let i = 0; i < 3; i++) {
      S.limb(cx - 11.4 + i * 2.1, shY + 4.2, 0.9, cx - 12.8 + i * 2.1, shY - 4.6, 0.8, '#f0e0b0');
      S.disc(cx - 12.8 + i * 2.1, shY - 5, 1.4, 1.2, i % 2 ? '#e8d29a' : '#ffffff');
    }
    S.poly([[cx + 8.2 + lean * 0.5, shY + 0.4], [cx + 12.8 + lean * 0.5, shY - 1.8], [cx + 11.4 + lean * 0.5, shY + 3.2]],
      (x, y) => sdTone(['#2c7a4a', '#4aa06a', '#7fdc9c', '#c8ffd8'], ((x - cx) / 11) * 0.8, -0.2));
  } else if (job === 'mage') {
    S.poly([[cx - 9.8, hipY - 3], [cx + 9.8, hipY - 3], [cx + 12.6, 78], [cx - 12.8, 78]], (x, y) => {
      const u = (x - cx) / 12.6;
      const v = (y - hipY) / 20;
      return sdTone(SDC.purple, u * 0.95, (v - 0.4) * 1.2);
    });
    S.poly([[cx - 9.8, hipY - 3], [cx + 9.8, hipY - 3], [cx + 10.4, hipY + 1.6], [cx - 10.4, hipY + 1.6]], '#a888e8');
    S.limb(cx, hipY + 2.4, 0.9, cx, 77, 0.8, 'rgba(200,170,255,0.5)');
    S.rect(cx - 12.6, 77, 25.2, 1.2, '#3a2758');
    S.poly([[cx + lean * 0.4, shY + 4.8], [cx + 3.2 + lean * 0.4, shY + 8], [cx + lean * 0.4, shY + 11.2], [cx - 3.2 + lean * 0.4, shY + 8]], '#e0d0ff');
    S.rect(cx - 0.7 + lean * 0.4, shY + 6.6, 1.5, 2.8, '#6a4aa8');
    S.poly([[cx - 11.8 + lean * 0.5, shY - 0.6], [cx + 11.8 + lean * 0.5, shY - 0.6], [cx + 10.6, shY + 5.4], [cx - 10.6, shY + 5.4]], (x, y) => {
      const u = (x - cx) / 11.8;
      return sdTone([SDC.purple[0], SDC.purple[1], '#5b3f92', '#8a6fd0'], u * 0.9, -0.2);
    });
    S.rect(cx - 11, shY + 4.8, 22, 0.9, '#8a6fd0');
  }
  // 벨트
  S.rect(cx - 10, hipY - 2.8, 20, 3.4, SDC.belt[2]);
  S.rect(cx - 10, hipY - 2.8, 20, 1.2, SDC.belt[3]);
  S.rect(cx - 10, hipY - 0.4, 20, 1.0, SDC.belt[0]);
  S.rect(cx - 2.2, hipY - 3.2, 4.4, 4.2, SDC.gold[1]);
  S.rect(cx - 1.4, hipY - 2.4, 2.8, 2.6, SDC.gold[0]);

  /* ================= 앞쪽 다리 ================= */
  drawLeg(hipR, footR, true);

  /* ================= 머리 ================= */
  S.limb(cx + lean * 0.5, neckY - 2.4, 3.1, cx + lean * 0.6, neckY + 4, 3.6, (tt, ss) => sdToneS(SDC.skin2, ss));
  // 뒷머리
  S.poly(sdOvalPts(hc.x, hc.y - 1.4, 15.2, 14.0, 30, 0.05), (nx, ny) => sdTone(HR, nx, ny));
  // 정수리 광택 + 결
  S.poly(sdOvalPts(hc.x - 3, hc.y - 8.6, 8.0, 4.2, 20, 0.1), 'rgba(150,100,62,0.28)');
  S.limb(hc.x - 8.6, hc.y - 9.4, 1.0, hc.x - 12.6, hc.y + 1.0, 1.0, 'rgba(40,20,8,0.35)');
  S.limb(hc.x + 6.6, hc.y - 10.4, 1.0, hc.x + 11.6, hc.y - 1.0, 1.0, 'rgba(40,20,8,0.3)');
  // 귀
  S.disc(hc.x - 12.6, hc.y + 3.6, 2.8, 3.4, (nx, ny) => sdTone(SK, nx, ny));
  S.disc(hc.x + 12.6, hc.y + 3.6, 2.8, 3.4, (nx, ny) => sdTone(SK, nx, ny));
  S.dot(hc.x - 12.6, hc.y + 3.8, SK[1]);
  S.dot(hc.x + 12.6, hc.y + 3.8, SK[1]);
  // 얼굴
  S.poly(sdOvalPts(hc.x, hc.y + 0.6, 12.2, 11.4, 30, 0.22), (nx, ny) => sdTone(SK, nx, ny));
  // 오른쪽 그늘
  S.poly([[hc.x + 7.6, hc.y - 6.6], [hc.x + 12.4, hc.y - 2], [hc.x + 11.2, hc.y + 8], [hc.x + 5.6, hc.y + 10.6]], 'rgba(210,150,110,0.2)');

  /* 눈 */
  const blinkT = (t * 0.9 + (p.x || 0) * 0.013) % 3.4;
  const blinking = blinkT < 0.11;
  const eyeY = hc.y + 2.6;
  const eyes = [hc.x - 5.9, hc.x + 5.9];
  for (let e = 0; e < 2; e++) {
    const ex = eyes[e];
    if (blinking) {
      S.limb(ex - 3.4, eyeY + 1.0, 1.0, ex + 3.4, eyeY + 1.0, 1.0, '#3a2318');
      S.dot(ex + 3.9, eyeY + 0.5, '#3a2318');
      S.dot(ex - 3.6, eyeY + 1.5, '#3a2318');
      continue;
    }
    // 눈 테두리
    S.disc(ex, eyeY, 4.2, 4.6, '#3a2318');
    // 흰자
    S.disc(ex, eyeY, 3.6, 4.0, (nx, ny) => (ny < -0.55 ? '#ece1d6' : '#fffdfa'));
    // 홍채
    S.disc(ex + 0.1, eyeY + 0.5, 2.5, 3.2, (nx, ny) => {
      if (ny < -0.5) return '#2b5a94';
      if (ny > 0.55) return '#7cbbec';
      return '#3f7ac0';
    });
    // 동공
    S.disc(ex + 0.1, eyeY + 0.6, 1.3, 1.8, '#18213c');
    // 하이라이트
    S.disc(ex - 1.1, eyeY - 1.3, 1.4, 1.5, '#ffffff');
    S.dot(ex + 1.6, eyeY + 2.0, '#e6f4ff');
    // 윗 속눈썹
    S.limb(ex - 3.6, eyeY - 3.0, 1.1, ex + 3.6, eyeY - 3.2, 1.1, '#2e1c0d');
    S.dot(ex + 4.2, eyeY - 3.6, '#2e1c0d');
    S.dot(ex - 4.0, eyeY - 3.2, '#2e1c0d');
    // 눈썹
    S.limb(ex - 3.2, eyeY - 5.2, 0.9, ex + 3.0, eyeY - 5.8, 0.9, HR[1]);
  }
  // 볼터치
  S.disc(hc.x - 9.4, eyeY + 3.9, 2.9, 1.6, 'rgba(244,140,130,0.38)');
  S.disc(hc.x + 9.4, eyeY + 3.9, 2.9, 1.6, 'rgba(244,140,130,0.38)');
  // 코
  S.dot(hc.x + 1.3, eyeY + 4.0, 'rgba(196,136,98,0.8)');
  S.dot(hc.x + 0.5, eyeY + 4.6, 'rgba(196,136,98,0.45)');
  // 턱 그늘
  S.limb(hc.x - 4.6, eyeY + 8.6, 0.9, hc.x + 4.6, eyeY + 8.6, 0.9, 'rgba(215,160,120,0.35)');
  // 입
  if (attacking) {
    S.poly([[hc.x - 2.4, eyeY + 5.6], [hc.x + 2.4, eyeY + 5.4], [hc.x + 1.5, eyeY + 7.6], [hc.x - 1.5, eyeY + 7.6]],
      (x, y) => sdTone(['#5d211c', '#7d2f26', '#a8433a', '#d07060'], (x - hc.x) / 2, (y - eyeY) / 2));
    S.rect(hc.x - 1.3, eyeY + 5.6, 2.6, 1.0, '#fff6ec');
  } else if (guitar) {
    S.limb(hc.x - 2.8, eyeY + 6.2, 1.0, hc.x + 2.8, eyeY + 6.0, 1.0, '#a8554c');
  } else {
    S.dot(hc.x - 2.0, eyeY + 6.2, '#b8635a');
    S.dot(hc.x - 1.0, eyeY + 6.5, '#b8635a');
    S.dot(hc.x + 0.4, eyeY + 6.5, '#b8635a');
    S.dot(hc.x + 1.4, eyeY + 6.2, '#b8635a');
  }

  /* 앞머리 */
  const by = hc.y;
  // 앞머리 갈래 (이마 위로)
  S.poly([
    [hc.x - 14.0, by - 2.0], [hc.x - 13.2, by - 9.2], [hc.x - 8.4, by - 13.0],
    [hc.x - 1, by - 14.2], [hc.x + 7.2, by - 13.0], [hc.x + 12.8, by - 9.0],
    [hc.x + 14.2, by - 3.2], [hc.x + 12.0, by - 7.0], [hc.x + 9.2, by - 4.2],
    [hc.x + 6.0, by - 8.2], [hc.x + 2.4, by - 3.8], [hc.x - 1.4, by - 8.6],
    [hc.x - 5.0, by - 4.2], [hc.x - 8.2, by - 8.6], [hc.x - 11.2, by - 4.4]
  ], (x, y) => {
    const u = (x - hc.x) / 14;
    const v = (y - (by - 14)) / 14;
    return sdTone(HR, u * 0.5, (v - 0.4) * 1.05);
  });
  // 하이라이트
  S.limb(hc.x - 9.0, by - 9.0, 1.1, hc.x - 5.2, by - 10.8, 1.1, 'rgba(150,102,64,0.75)');
  S.limb(hc.x - 0.6, by - 12.0, 1.2, hc.x + 4.6, by - 11.2, 1.2, 'rgba(155,105,66,0.5)');
  S.limb(hc.x + 7.2, by - 9.8, 1.1, hc.x + 10.8, by - 7.2, 1.1, 'rgba(155,105,66,0.36)');
  // 옆머리
  S.poly([[hc.x - 14.4, by - 3], [hc.x - 15.6, by + 4], [hc.x - 14, by + 12.6],
          [hc.x - 10.6, by + 13.4], [hc.x - 10.2, by + 3], [hc.x - 11, by - 3]], (x, y) => {
    const u = (x - (hc.x - 13)) / 3.4;
    return sdTone(HR, u * 0.9, -0.3);
  });
  S.poly([[hc.x + 14, by - 4], [hc.x + 15.8, by + 3.4], [hc.x + 14.4, by + 12],
          [hc.x + 11.2, by + 12.8], [hc.x + 11, by + 2.4], [hc.x + 11.6, by - 4]], (x, y) => {
    const u = (x - (hc.x + 13)) / 3.4;
    return sdTone([HR[0], HR[1], '#4a2712', '#7a4a28'], u * 0.9, -0.3);
  });
  // 잔머리
  S.limb(hc.x - 2, by - 14, 1.3, hc.x + 2.8, by - 17, 0.8, HR[2]);
  S.limb(hc.x + 2.8, by - 17, 0.8, hc.x + 6.2, by - 15.6, 0.6, HR[1]);

  /* ================= 모자 ================= */
  sd_hat(S, hatId, hc, t);

  /* ================= 앞쪽 팔 + 무기 ================= */
  const shFront = { x: rsX, y: shY + 2 };
  let handX = shFront.x + Math.cos(armAng) * armLen + thrust * 0.8;
  let handY = shFront.y + Math.sin(armAng) * armLen;
  {
    const dx = handX - shFront.x, dy = handY - shFront.y;
    const ex = shFront.x + dx * 0.5 + 2.0, ey = shFront.y + dy * 0.5;
    S.limb(shFront.x, shFront.y, 4.2, ex, ey, 3.7, (tt, ss) => sdToneS(SDC.shirt, ss));
    S.limb(ex, ey, 3.6, handX, handY, 2.9, (tt, ss) => ((job === 'mage' || tt < 0.4) ? sdToneS(SDC.shirt, ss) : sdToneS(SK, ss)));
    if (job !== 'mage') {
      const bx = ex + (handX - ex) * 0.8, byy = ey + (handY - ey) * 0.8;
      S.limb(bx - 0.9, byy - 0.9, 3.2, bx + 0.9, byy + 0.9, 3.2, (tt, ss) => sdToneS(SDC.leather, ss));
    }
  }
  if (attacking && skill) {
    S.limb(cx - 7, shY + 6, 3.2, handX - 2.6, handY + 1, 2.6, (tt, ss) => sdToneS(SDC.shirt, ss));
  }
  const wpnAng = attacking ? armAng : (airborne ? 2.5 : 2.72);
  if (wstId) sd_weapon(S, wstId, handX, handY, wpnAng, t, enhLv);
  S.disc(handX, handY, 3.6, 3.6, (nx, ny) => sdTone(SK, nx, ny));
  S.dot(handX + 2.0, handY - 1.8, SK[3]);
  S.dot(handX - 1.8, handY + 2.2, SK[0]);
  if (job === 'mage') {
    const orbA = 0.55 + 0.35 * Math.sin(t * 5);
    const ox = handBack.x - 1.5, oy = handBack.y - 3.8;
    S.disc(ox, oy, 3.4, 3.4, 'rgba(200,168,255,' + (0.45 + orbA * 0.35).toFixed(2) + ')');
    S.disc(ox, oy, 1.8, 1.8, 'rgba(255,255,255,' + (0.6 + orbA * 0.3).toFixed(2) + ')');
  }

  S.outline(SDC.dark, 1, 1);
  S.meta = {
    cx: cx, handX: handX, handY: handY, shX: shFront.x, shY: shFront.y,
    armAng: armAng, attacking: attacking, step: step, skill: skill, pr: pr,
    trailA0: trailA0, trailA1: trailA1, trailR: trailR, trailW: trailW, trailCol: trailCol,
    thrust: thrust, eased: eased, lean: lean, topY: 94 - gY
  };
  return S;
}

/* ============================================================
   NPC 스프라이트 — 힐러 마리 · 상인 덕팔
   ============================================================ */
/* 현지 NPC 폴백 도트 팔레트 — 시트가 없을 때만 쓴다 */
const REGION_NPC_PALETTE = {
  starwatcher: { hair: ['#6a6a86', '#9a9ab4', '#d4d4e4', '#f6f6ff'], robe: ['#1e2244', '#2f3766', '#4a5690', '#7a86bc'],
    trim: '#e8d08a', scarf: '#c8d8ff', hood: true, prop: 'telescope' },
  lighthouse: { hair: ['#8a8a86', '#b4b4ae', '#e2e2da', '#fbfbf4'], robe: ['#5a4222', '#7a5c32', '#a07a44', '#c9a468'],
    trim: '#3f6a5a', scarf: '#3f6a5a', hood: false, prop: 'lantern' },
  postman: { hair: ['#5a3a1c', '#7a5228', '#a0743c', '#c89a5a'], robe: ['#2a4a6e', '#3a6490', '#5a8ab8', '#9cc4e0'],
    trim: '#f4e8cc', scarf: '#f4e8cc', hood: false, prop: 'satchel' },
  clockwright: { hair: ['#6a2a1c', '#8a4028', '#b45a34', '#d88a5a'], robe: ['#2e241c', '#4a3a2a', '#6e5238', '#9a7a54'],
    trim: '#c9a24a', scarf: '#e8dcc0', hood: false, prop: 'key' },
  danbi: { hair: ['#3a2818', '#5a4028', '#8a6a44', '#b89068'], robe: ['#3a5a2e', '#4f7a3c', '#6f9a52', '#a8c47a'],
    trim: '#c8b48a', scarf: '#a8e0a0', hood: false, prop: 'spade' },
  hyeonbok: { hair: ['#6a6a68', '#9a9a94', '#c8c8c0', '#f0f0ea'], robe: ['#2a3038', '#3a4450', '#556270', '#8a98a4'],
    trim: '#c8a04a', scarf: '#4a6a8a', hood: false, prop: 'lantern' },
  isol: { hair: ['#4a3018', '#6a4a28', '#96703f', '#c8a070'], robe: ['#22303e', '#33465a', '#4a6478', '#8aa2b4'],
    trim: '#e8d8a8', scarf: '#f0d8ff', hood: false, prop: 'satchel' },
  sundeok: { hair: ['#5a5a56', '#8a8a84', '#b8b8b0', '#e8e8de'], robe: ['#1e3a36', '#2c5450', '#3f6f68', '#7aa898'],
    trim: '#c8a04a', scarf: '#8fcbb8', hood: false, prop: 'rope' }
};

function sd_npc(npc, t) {
  const S = sdNew(120, 96);
  const breath = Math.sin(t * 1.9 + (npc.x || 0) * 0.02);
  const bob = Math.round(breath * 1.4) / 2;
  const blinkT = (t * 0.72 + (npc.x || 0) * 0.011) % 3.7;
  const blinking = blinkT < 0.13;
  const SK = SDC.skin;
  const cx = 60;
  const gY = 84;

  if (npc.type === 'healer') {
    /* ============================================================
       힐러 마리 — 초상화(portrait-mari.webp) 기반 재디자인
         · 밤갈색 웨이브 머리 + 한쪽 낮은 옆 묶음 + 초록 리본
         · 크림빛 로브 + 세이지 그린 숄(흰 잎 자수) + 초록 리본 장식
         · 가슴을 가로지르는 가죽 끈 · 허브 주머니 · 유리 약병
         · 올린 손의 초록 치유 빛 / 지팡이(나뭇가지 크룩)
       ============================================================ */
    const HR = P4('#38220f', '#573820', '#7a5232', '#a87c50');
    const HI = '#c9a173';
    const skin = P4('#c08a68', '#e6b995', '#f9d8bb', '#fff4e6');
    const robe = P4('#b4aa93', '#d4cbb4', '#ece5d0', '#fbf7ea');
    const shawl = P4('#28452f', '#3c6747', '#5c8a63', '#8fba8c');
    const hc = { x: cx + 0.2, y: 25.5 + bob * 0.8 };
    const shY = 46 + bob;
    const hipY = 62 + bob;
    const sway = Math.sin(t * 1.3) * 0.9;

    /* ---- 지팡이 (뒤, 화면 왼쪽) ---- */
    const stX = cx - 16.6, stTop = 21 + bob;
    S.limb(stX + 0.8, gY - 2, 1.7, stX + 1.7, stTop + 2, 1.5,
      (tt, ss) => sdToneS(['#4e3318', '#6f4a28', '#96683c', '#bd9060'], ss));
    S.disc(stX + 1.8, stTop - 4.2, 5.4, 5.4, (nx, ny) => {
      const d = Math.sqrt(nx * nx + ny * ny);
      if (d < 0.58) return 'rgba(160,240,190,0.20)';
      return sdTone(['#4e3318', '#6f4a28', '#96683c', '#bd9060'], nx, ny);
    });
    S.disc(stX + 1.8, stTop - 4.2, 2.9, 2.9, 'rgba(150,240,190,' + (0.44 + 0.18 * Math.sin(t * 2.6)).toFixed(2) + ')');
    S.disc(stX + 0.9, stTop - 5.2, 1.25, 1.25, 'rgba(255,255,240,0.92)');
    S.disc(stX - 2.6, stTop - 9.8, 2.6, 1.5, '#6f9e7a');
    S.disc(stX - 3.4, stTop - 8.2, 1.8, 1.1, '#8fc39a');
    S.disc(stX + 5.0, stTop - 9.0, 2.2, 1.3, '#7fae83');
    S.dot(stX - 1.0, stTop - 10.4, '#cfe8c8');

    /* ---- 신발 ---- */
    S.poly([[cx - 6.6, gY - 3.4], [cx - 1.2, gY - 3.4], [cx - 1.4, gY - 0.4], [cx - 7.0, gY - 0.4]],
      (x, y) => sdTone(['#3a2114', '#553317', '#7a4c28', '#9c6a3c'], 0.1, 0.5));
    S.poly([[cx + 1.2, gY - 3.4], [cx + 6.6, gY - 3.4], [cx + 7.0, gY - 0.4], [cx + 1.4, gY - 0.4]],
      (x, y) => sdTone(['#3a2114', '#553317', '#7a4c28', '#9c6a3c'], 0.1, 0.5));

    /* ---- 로브 스커트 (크림) ---- */
    S.poly([[cx - 8.8, hipY - 6], [cx + 8.8, hipY - 6], [cx + 13.0, gY - 1.6], [cx - 13.0, gY - 1.6]], (x, y) => {
      const u = (x - cx) / 13;
      const v = (y - hipY) / 22;
      return sdTone(robe, u * 0.92, (v - 0.42) * 1.05);
    });
    // 세로 주름
    S.limb(cx - 5.0, hipY - 4, 0.7, cx - 6.6, gY - 2.4, 0.7, 'rgba(150,140,116,0.42)');
    S.limb(cx + 5.2, hipY - 4, 0.7, cx + 6.8, gY - 2.4, 0.7, 'rgba(150,140,116,0.36)');
    // 앞자락 밝은 면 + 밑단
    S.poly([[cx - 3.4, hipY - 5], [cx + 3.4, hipY - 5], [cx + 4.6, gY - 2.6], [cx - 4.6, gY - 2.6]], (x, y) => {
      const u = (x - cx) / 4.6;
      const v = (y - hipY) / 22;
      return sdTone(['#d8cfb8', '#e8e1ca', '#f6f1de', '#ffffff'], u * 0.8, (v - 0.4) * 0.9);
    });
    S.rect(cx - 13.0, gY - 2.6, 26.0, 1.1, '#c2b69c');

    /* ---- 상체 (크림 로브) ---- */
    S.poly([[cx - 8.4, shY + 0.6], [cx + 8.4, shY + 0.6], [cx + 8.8, hipY - 4], [cx - 8.8, hipY - 4]], (x, y) => {
      const u = (x - cx) / 8.8;
      const v = (y - shY) / 18;
      return sdTone(robe, u * 0.9, (v - 0.42) * 1.0);
    });
    // 여민 옷깃 (V) — 안쪽 그늘
    S.poly([[cx - 5.2, shY + 0.4], [cx, shY + 7.6], [cx + 5.2, shY + 0.4], [cx + 3.2, shY - 0.6], [cx - 3.2, shY - 0.6]],
      (x, y) => sdTone(['#a89e88', '#c4baa2', '#ded6bf', '#f0ead6'], 0, 0.45));
    S.limb(cx - 5.0, shY + 0.2, 1.0, cx, shY + 7.4, 1.0, '#8fae8a');
    S.limb(cx + 5.0, shY + 0.2, 1.0, cx, shY + 7.4, 1.0, '#7ea079');
    // 허리 띠 (세이지)
    S.rect(cx - 8.6, hipY - 6.2, 17.2, 2.2, shawl[1]);
    S.rect(cx - 8.6, hipY - 6.2, 17.2, 0.8, shawl[2]);

    /* ---- 세이지 숄 (어깨 망토 + V) ---- */
    S.poly([[cx - 12.0, shY - 1.8], [cx + 12.0, shY - 1.8], [cx + 11.6, shY + 5.6],
            [cx + 7.6, shY + 10.0], [cx + 3.4, shY + 7.0], [cx, shY + 10.8],
            [cx - 3.4, shY + 7.0], [cx - 7.6, shY + 10.0], [cx - 11.6, shY + 5.6]], (x, y) => {
      const u = (x - cx) / 12;
      const v = (y - shY) / 12.6;
      return sdTone(shawl, u * 0.9, (v - 0.35) * 1.2);
    });
    // 숄 테두리 (밝은 실선)
    S.limb(cx - 11.4, shY + 5.4, 0.8, cx - 7.6, shY + 9.4, 0.8, '#a8cfa8');
    S.limb(cx + 11.4, shY + 5.4, 0.8, cx + 7.6, shY + 9.4, 0.8, '#a8cfa8');
    S.limb(cx - 3.2, shY + 7.0, 0.7, cx, shY + 10.4, 0.7, '#8fba8c');
    S.limb(cx + 3.2, shY + 7.0, 0.7, cx, shY + 10.4, 0.7, '#8fba8c');
    // 흰 잎 자수 (초상화의 자수 패턴)
    S.dot(cx - 8.6, shY + 1.6, '#eaf6de'); S.dot(cx - 7.8, shY + 2.4, '#cfe8c4');
    S.dot(cx + 8.8, shY + 1.4, '#eaf6de'); S.dot(cx + 8.0, shY + 2.2, '#cfe8c4');
    S.dot(cx - 10.2, shY + 4.2, '#cfe8c4');
    S.dot(cx - 4.6, shY + 6.4, '#eaf6de'); S.dot(cx + 4.8, shY + 6.2, '#eaf6de');
    S.dot(cx - 7.6, shY + 7.4, '#cfe8c4');
    // 어깨 초록 리본 (왼쪽)
    S.disc(cx - 9.8, shY + 1.2, 2.6, 1.7, (nx, ny) => sdTone(['#3c6747', '#5b9268', '#7fbf84', '#b6e2b0'], nx, ny));
    S.disc(cx - 6.8, shY + 1.0, 2.2, 1.5, (nx, ny) => sdTone(['#3c6747', '#5b9268', '#7fbf84', '#b6e2b0'], nx, ny));
    S.dot(cx - 8.3, shY + 1.4, '#a8e0a0');
    S.limb(cx - 8.4, shY + 2.0, 1.0, cx - 9.0, shY + 6.4, 0.9, '#5b9268');
    S.limb(cx - 8.0, shY + 2.0, 0.9, cx - 7.0, shY + 5.8, 0.8, '#7fbf84');

    /* ---- 가슴 가죽 끈 + 허브 주머니 ---- */
    S.limb(cx + 6.8, shY + 0.8, 1.9, cx - 4.6, hipY - 3.0, 1.7,
      (tt, ss) => sdTone(['#3a2114', '#5c3720', '#7d4e2c', '#a06c42'], ss, 0.1));
    S.dot(cx + 5.6, shY + 4.4, '#d8b06a');       // 버클
    // 허브 주머니
    S.disc(cx - 6.6, hipY - 2.2, 4.6, 3.9, (nx, ny) => sdTone(['#3a2114', '#5c3720', '#7d4e2c', '#a06c42'], nx, ny));
    S.limb(cx - 9.4, hipY - 4.2, 0.7, cx - 4.0, hipY - 4.4, 0.7, '#c99a5e');
    S.disc(cx - 7.6, hipY - 4.6, 2.0, 1.3, '#6f9e7a');
    S.disc(cx - 5.4, hipY - 5.0, 1.8, 1.1, '#8fc39a');
    S.dot(cx - 7.0, hipY - 5.6, '#cfe8c8');
    // 유리 약병
    S.rect(cx - 11.8, hipY - 5.0, 2.6, 4.4, 'rgba(180,235,196,0.9)');
    S.rect(cx - 11.8, hipY - 5.0, 2.6, 1.2, '#e8fff0');
    S.rect(cx - 11.6, hipY - 6.4, 2.2, 1.6, '#a06c42');

    /* ---- 팔 ---- */
    // 오른팔 (화면 왼쪽) — 지팡이를 잡은 손
    const handS = { x: cx - 13.8 + sway * 0.2, y: hipY - 2.6 };
    S.limb(cx - 9.0, shY + 2.0, 4.4, cx - 12.4, hipY - 9.0, 3.6,
      (tt, ss) => sdToneS(robe, ss));
    S.limb(cx - 12.4, hipY - 9.0, 3.5, handS.x, handS.y - 2.4, 3.0,
      (tt, ss) => sdToneS(robe, ss));
    // 소매 초록 리본
    S.limb(cx - 12.6, hipY - 9.4, 1.0, cx - 12.2, hipY - 7.6, 1.0, '#5b9268');
    S.dot(cx - 14.6, hipY - 8.4, '#7fbf84');
    S.disc(handS.x, handS.y, 3.2, 3.2, (nx, ny) => sdTone(skin, nx, ny));
    S.dot(handS.x + 1.6, handS.y + 1.4, skin[3]);
    // 왼팔 (화면 오른쪽) — 치유 빛을 올린 손
    const handF = { x: cx + 15.2 + sway * 0.5, y: hipY - 15.0 + sway * 0.4 };
    S.limb(cx + 9.0, shY + 2.0, 4.4, cx + 13.4, hipY - 10.4, 3.6,
      (tt, ss) => sdToneS(robe, ss));
    S.limb(cx + 13.4, hipY - 10.4, 3.5, handF.x - 0.6, handF.y + 1.6, 3.0,
      (tt, ss) => sdToneS(skin, ss));
    // 소매 끝 + 리본
    S.limb(cx + 13.0, hipY - 11.6, 3.4, cx + 13.6, hipY - 9.4, 3.2, '#ddd4ba');
    S.limb(cx + 13.2, hipY - 9.6, 1.0, cx + 14.6, hipY - 8.4, 1.0, '#5b9268');
    S.dot(cx + 12.4, hipY - 8.0, '#7fbf84');
    // 손 + 손가락
    S.disc(handF.x, handF.y, 3.1, 3.1, (nx, ny) => sdTone(skin, nx, ny));
    S.limb(handF.x - 1.0, handF.y - 2.2, 1.0, handF.x - 1.8, handF.y - 5.0, 0.9, skin[2]);
    S.limb(handF.x + 1.0, handF.y - 2.6, 1.0, handF.x + 1.4, handF.y - 5.4, 0.9, skin[2]);
    S.dot(handF.x + 2.0, handF.y - 4.6, skin[3]);
    // 치유 빛 (손끝에서 피어오르는 연녹빛)
    const glowA = (0.24 + 0.12 * Math.sin(t * 2.6)).toFixed(2);
    S.disc(handF.x + 1.8, handF.y - 3.4, 3.0, 3.0, 'rgba(150,245,190,' + glowA + ')');
    S.disc(handF.x + 3.0, handF.y - 6.0, 1.6, 1.6, 'rgba(190,255,215,0.55)');
    S.dot(handF.x + 1.2, handF.y - 3.6, 'rgba(245,255,248,0.95)');
    S.dot(handF.x + 3.6, handF.y - 7.6, 'rgba(215,255,228,0.8)');
    S.dot(handF.x - 0.4, handF.y - 6.4, 'rgba(215,255,228,0.55)');

    /* ---- 목 / 얼굴 ---- */
    S.limb(cx, shY - 3.2, 2.6, cx, shY + 2.4, 3.0, (tt, ss) => sdToneS(skin, ss));
    // 뒷머리
    S.disc(hc.x, hc.y - 0.4, 13.8, 13.2, (nx, ny) => sdTone(HR, nx, ny));
    // 낮은 옆 묶음 (화면 왼쪽)
    S.disc(hc.x - 11.0, hc.y + 11.0, 5.2, 4.6, (nx, ny) => sdTone(['#2e1b0c', '#4a2e18', '#6d4628', '#96683c'], nx, ny));
    S.disc(hc.x - 11.4, hc.y + 12.4, 4.4, 4.0, (nx, ny) => sdTone(['#38220f', '#573820', '#7a5232', '#a87c50'], nx, ny));
    S.disc(hc.x - 12.2, hc.y + 15.2, 3.4, 3.2, (nx, ny) => sdTone(['#2e1b0c', '#4a2e18', '#6d4628', '#96683c'], nx, ny));
    S.disc(hc.x - 11.8, hc.y + 18.0, 2.4, 2.4, (nx, ny) => sdTone(['#38220f', '#573820', '#7a5232', '#a87c50'], nx, ny));
    S.dot(hc.x - 10.6, hc.y + 12.0, 'rgba(201,161,115,0.5)');
    S.dot(hc.x - 11.8, hc.y + 15.8, 'rgba(201,161,115,0.36)');
    // 묶음 초록 리본
    S.disc(hc.x - 9.4, hc.y + 8.4, 2.2, 1.5, '#5b9268');
    S.disc(hc.x - 12.0, hc.y + 8.2, 1.9, 1.3, '#7fbf84');
    S.dot(hc.x - 10.8, hc.y + 8.6, '#b6e2b0');
    // 얼굴 — 평평한 피부 + 가장자리 그늘 (초상화의 밝은 살색)
    S.poly(sdOvalPts(hc.x, hc.y + 1.8, 10.8, 10.4, 32, 0.22), (x, y) => {
      const nx = (x - hc.x) / 10.8, ny = (y - (hc.y + 1.8)) / 10.4;
      if (ny > 0.70 || nx < -0.80 || nx > 0.80) return skin[1];
      return skin[2];
    });
    // 귀
    S.disc(hc.x - 10.9, hc.y + 3.2, 1.7, 2.3, (nx, ny) => sdTone(skin, nx, ny));
    S.disc(hc.x + 10.9, hc.y + 3.2, 1.7, 2.3, (nx, ny) => sdTone(skin, nx, ny));

    // 눈 — 밝은 흰자 + 호박빛 갈색 홍채 (초상화의 따뜻한 눈매)
    const eyeY = hc.y + 4.6;
    for (let e = 0; e < 2; e++) {
      const ex = hc.x + (e === 0 ? -5.4 : 5.4);
      if (blinking) {
        S.limb(ex - 3.0, eyeY + 1.4, 1.0, ex + 3.0, eyeY + 1.2, 1.0, '#3b2415');
        S.dot(ex + 3.2, eyeY + 0.5, '#3b2415');
        S.dot(ex - 3.2, eyeY + 0.7, '#3b2415');
        S.limb(ex - 2.8, eyeY - 4.6, 0.8, ex + 2.6, eyeY - 4.9, 0.8, '#7a5232');
        continue;
      }
      // 흰자 + 아래 그늘 한 줄
      S.disc(ex, eyeY, 3.2, 3.5, (nx, ny) => (ny < -0.62 ? '#f6ecdf' : '#fffdf8'));
      S.limb(ex - 2.7, eyeY + 2.8, 0.6, ex + 2.7, eyeY + 2.6, 0.6, 'rgba(150,104,74,0.38)');
      // 홍채 (호박빛 갈색) — 눈 중앙에 크게
      S.disc(ex + 0.15, eyeY - 0.1, 2.4, 3.0, (nx, ny) => (ny < -0.58 ? '#5a3a1e' : (nx > 0.32 ? '#8a5c34' : '#b47e40')));
      S.disc(ex + 0.15, eyeY, 1.2, 1.7, '#241408');
      S.disc(ex - 1.0, eyeY - 1.5, 1.2, 1.3, '#ffffff');
      S.dot(ex + 1.9, eyeY + 2.0, '#f6e8d6');
      // 윗 속눈썹 + 눈꼬리
      S.rect(ex - 3.2, Math.round(eyeY) - 3, 6.5, 1, '#2e1c0d');
      S.dot(ex + 3.4, eyeY - 2.2, '#2e1c0d');
      S.dot(ex - 3.4, eyeY - 2.2, '#2e1c0d');
      // 눈썹 (얇은 아치)
      S.rect(ex - 2.9, Math.round(eyeY) - 5, 5.4, 1, '#96683c');
    }
    // 볼터치
    S.disc(hc.x - 7.4, eyeY + 2.2, 2.2, 1.2, 'rgba(242,158,144,0.30)');
    S.disc(hc.x + 7.4, eyeY + 2.2, 2.2, 1.2, 'rgba(242,158,144,0.30)');
    // 코 (점 하나 + 콧방울 그늘)
    S.dot(hc.x + 1.1, eyeY + 3.4, 'rgba(196,132,102,0.85)');
    S.dot(hc.x + 0.4, eyeY + 3.4, 'rgba(255,246,234,0.5)');
    // 입 (부드러운 미소)
    S.dot(hc.x - 2.4, eyeY + 5.4, '#b8625a');
    S.dot(hc.x - 1.2, eyeY + 5.9, '#b8625a');
    S.dot(hc.x + 0.4, eyeY + 6.0, '#b8625a');
    S.dot(hc.x + 1.8, eyeY + 5.6, '#b8625a');
    S.dot(hc.x + 2.6, eyeY + 4.9, '#b8625a');
    S.limb(hc.x - 1.1, eyeY + 6.2, 0.5, hc.x + 1.1, eyeY + 6.1, 0.5, 'rgba(230,172,148,0.6)');

    // 앞머리 — 가르마 + 한쪽으로 흐르는 웨이브
    const by = hc.y;
    S.poly([
      [hc.x - 13.2, by + 3.4], [hc.x - 12.4, by - 7.4], [hc.x - 7.8, by - 11.8],
      [hc.x - 0.8, by - 13.0], [hc.x + 6.8, by - 12.2], [hc.x + 12.0, by - 7.8],
      [hc.x + 13.0, by + 3.0], [hc.x + 11.6, by - 3.8], [hc.x + 8.4, by - 5.8],
      [hc.x + 4.8, by - 3.0], [hc.x + 0.8, by - 5.6], [hc.x - 3.2, by - 2.6],
      [hc.x - 6.8, by - 5.4], [hc.x - 10.4, by - 2.8]
    ], (x, y) => {
      const u = (x - hc.x) / 13.2;
      const v = (y - (by - 13.0)) / 14;
      return sdTone(HR, u * 0.5, (v - 0.42) * 1.05);
    });
    // 머리 결 하이라이트
    S.limb(hc.x - 9.6, by - 7.8, 1.1, hc.x - 3.0, by - 10.6, 1.0, 'rgba(201,161,115,0.55)');
    S.limb(hc.x + 0.6, by - 11.2, 1.0, hc.x + 7.2, by - 9.8, 0.9, 'rgba(201,161,115,0.42)');
    S.limb(hc.x - 7.4, by - 3.8, 0.8, hc.x - 4.2, by - 6.6, 0.7, 'rgba(201,161,115,0.38)');
    // 옆머리 (얼굴을 감싸는 웨이브)
    S.poly([[hc.x - 14.0, by - 2.2], [hc.x - 15.2, by + 5.4], [hc.x - 13.6, by + 13.2],
            [hc.x - 11.0, by + 13.6], [hc.x - 10.9, by + 3.8], [hc.x - 11.6, by - 2.2]], (x, y) => {
      const u = (x - (hc.x - 13)) / 3.2;
      return sdTone(HR, u * 0.9, -0.3);
    });
    S.poly([[hc.x + 13.4, by - 2.8], [hc.x + 14.6, by + 4.6], [hc.x + 13.2, by + 11.6],
            [hc.x + 11.4, by + 12.0], [hc.x + 11.2, by + 3.2], [hc.x + 11.8, by - 2.8]], (x, y) => {
      const u = (x - (hc.x + 13)) / 2.8;
      return sdTone([HR[1], HR[1], '#8a5c34', '#b98a5e'], u * 0.9, -0.3);
    });
    S.dot(hc.x - 13.2, by + 6.4, 'rgba(201,161,115,0.45)');
    S.dot(hc.x + 13.0, by + 5.8, 'rgba(201,161,115,0.42)');
    // 잎 머리핀
    S.disc(hc.x + 11.0, hc.y - 9.6, 2.6, 1.5, '#6f9e7a');
    S.dot(hc.x + 10.0, hc.y - 10.2, '#cfe8c8');
    S.dot(hc.x + 11.4, hc.y - 8.9, '#cfe8c8');
  } else if (npc.type === 'shop' || !REGION_NPC_PALETTE[npc.type]) {
    /* ============================================================
       상인 덕팔 — 초상화(portrait-deokpal.webp) 기반 재디자인
         · 새까만 곱슬머리 + 이마가 훤한 헤어라인 + 구레나룻 컬
         · 두꺼운 눈썹 · 큰 콧수염 · 넓은 미소 · 겹 턱
         · 크림 셔츠(깃 벌어진) + 갈색 가죽 조끼(남색 안감·가죽 끈)
         · 금화가 담긴 허리 주머니 · 손랜턴 · 통통한 배
       ============================================================ */
    const HR = P4('#0d0a07', '#1b1510', '#2b231a', '#463a2c');
    const skin = P4('#a86a45', '#d0925f', '#eebc93', '#ffe2c6');
    const shirt = P4('#b4a98c', '#d5cbae', '#efe6cc', '#fffbe9');
    const vest = P4('#281809', '#432814', '#63401f', '#8a5c30');
    const lining = '#33405f';
    const hc = { x: cx + 0.4, y: 26.0 + bob * 0.8 };
    const shY = 46 + bob;
    const hipY = 64.5 + bob;
    const belly = 1.0 + breath * 0.28;

    /* ---- 다리 / 장화 (짧고 두툼) ---- */
    S.limb(cx - 5.2, hipY - 3, 5.8, cx - 5.8, gY - 9, 5.0, (tt, ss) => sdToneS(['#332716', '#4a3a22', '#66512f', '#84703f'], ss));
    S.limb(cx + 5.2, hipY - 3, 5.8, cx + 5.8, gY - 9, 5.0, (tt, ss) => sdToneS(['#2f2416', '#4a3a22', '#66512f', '#84703f'], ss));
    S.limb(cx - 5.8, gY - 9, 5.0, cx - 5.8, gY - 3, 4.6, (tt, ss) => sdToneS(SDC.bootB, ss));
    S.limb(cx + 5.8, gY - 9, 5.0, cx + 5.8, gY - 3, 4.6, (tt, ss) => sdToneS(SDC.boot, ss));
    S.poly([[cx - 11.4, gY - 3.6], [cx - 1.6, gY - 3.6], [cx - 2.0, gY - 0.4], [cx - 11.6, gY - 0.4]],
      (x, y) => sdTone(SDC.bootB, 0.2, 0.5));
    S.poly([[cx + 1.6, gY - 3.6], [cx + 11.6, gY - 3.6], [cx + 11.4, gY - 0.4], [cx + 2.0, gY - 0.4]],
      (x, y) => sdTone(SDC.boot, 0.2, 0.5));
    S.rect(cx - 11.6, gY - 1.2, 23.2, 0.9, 'rgba(26,14,6,0.45)');

    /* ---- 배 (크림 셔츠) ---- */
    S.disc(cx, hipY - 7.6, 16.2, 11.2 * belly, (nx, ny) => sdTone(shirt, nx * 0.95, ny * 0.75));
    // 셔츠 주름 (배 위)
    S.limb(cx - 10.4, hipY - 10, 0.8, cx - 11.6, hipY - 2, 0.8, 'rgba(150,138,108,0.4)');
    S.limb(cx + 10.6, hipY - 9, 0.8, cx + 11.8, hipY - 2, 0.8, 'rgba(150,138,108,0.32)');

    /* ---- 가죽 조끼 (양쪽 앞자락 + 남색 안감) ---- */
    // 왼쪽 앞자락 (가슴 V에서 배 위로 여며짐)
    S.poly([[cx - 13.8, shY + 0.4], [cx - 5.4, shY + 0.4], [cx - 1.2, hipY - 10],
            [cx - 2.4, hipY + 0.8], [cx - 14.6, hipY + 0.8]], (x, y) => {
      const u = (x - (cx - 9)) / 6;
      const v = (y - shY) / 22;
      return sdTone(vest, u * 0.95, (v - 0.45) * 1.1);
    });
    // 오른쪽 앞자락
    S.poly([[cx + 5.4, shY + 0.4], [cx + 13.8, shY + 0.4], [cx + 14.6, hipY + 0.8],
            [cx + 2.4, hipY + 0.8], [cx + 1.2, hipY - 10]], (x, y) => {
      const u = (x - (cx + 9)) / 6;
      const v = (y - shY) / 22;
      return sdTone(vest, u * 0.95, (v - 0.45) * 1.1);
    });
    // 남색 안감 테 (V 안쪽)
    S.limb(cx - 5.4, shY + 0.6, 1.3, cx - 1.2, hipY - 10, 1.2, lining);
    S.limb(cx + 5.4, shY + 0.6, 1.3, cx + 1.2, hipY - 10, 1.2, lining);
    S.limb(cx - 5.0, shY + 1.0, 0.7, cx - 1.6, hipY - 10.4, 0.7, '#4a5c86');
    S.limb(cx + 5.0, shY + 1.0, 0.7, cx + 1.6, hipY - 10.4, 0.7, '#4a5c86');
    // 여며진 조끼 앞선 (배 위 세로 박음질)
    S.limb(cx, hipY - 9.6, 0.8, cx, hipY + 0.8, 0.8, 'rgba(58,32,14,0.55)');
    // 조끼 어깨 캡 (팔 위를 덮는 어깨선)
    S.disc(cx - 12.4, shY + 2.2, 4.4, 3.6, (nx, ny) => sdTone(vest, nx * 0.9, ny * 0.8));
    S.disc(cx + 12.4, shY + 2.2, 4.4, 3.6, (nx, ny) => sdTone(vest, nx * 0.9, ny * 0.8));
    S.limb(cx - 14.4, shY + 1.4, 1.0, cx - 10.4, shY + 1.2, 1.0, 'rgba(176,124,72,0.5)');
    S.limb(cx + 14.4, shY + 1.4, 1.0, cx + 10.4, shY + 1.2, 1.0, 'rgba(176,124,72,0.45)');
    // 조끼 어깨 하이라이트 · 밑단 그늘
    S.limb(cx - 13, shY + 1.8, 1.3, cx - 6.4, shY + 1.4, 1.2, 'rgba(176,124,72,0.5)');
    S.limb(cx + 13, shY + 1.8, 1.3, cx + 6.4, shY + 1.4, 1.2, 'rgba(176,124,72,0.42)');
    S.rect(cx - 14.6, hipY + 0.6, 29.2, 1.2, 'rgba(34,18,8,0.5)');
    // 가죽 끈 (조끼 앞선 스티치)
    for (let i = 0; i < 4; i++) {
      const ly = shY + 5.6 + i * 4.4;
      S.dot(cx - 2.6, ly, '#d8c49e');
      S.dot(cx + 1.6, ly, '#d8c49e');
    }
    // 셔츠 깃 (벌어진 크림 깃)
    S.poly([[cx - 5.4, shY + 0.6], [cx - 1.6, shY + 1.2], [cx - 2.4, shY + 6.4], [cx - 6.2, shY + 4.0]],
      (x, y) => sdTone(['#c4b997', '#e2d8ba', '#f7f0d8', '#fffdf0'], 0, 0.3));
    S.poly([[cx + 5.4, shY + 0.6], [cx + 1.6, shY + 1.2], [cx + 2.4, shY + 6.4], [cx + 6.2, shY + 4.0]],
      (x, y) => sdTone(['#c4b997', '#e2d8ba', '#f7f0d8', '#fffdf0'], 0, 0.3));
    // 벌어진 깃 사이의 가슴 (살색)
    S.poly([[cx - 2.4, shY + 1.2], [cx + 2.4, shY + 1.2], [cx + 1.4, shY + 6.4], [cx - 1.4, shY + 6.4]],
      (x, y) => sdTone(['#c08055', '#dfa878', '#f5cba2', '#ffe6c8'], 0, 0.2));
    // 셔츠 단추 (V 안쪽)
    S.dot(cx, shY + 7.6, '#a89a74');
    S.dot(cx, shY + 10.0, '#a89a74');

    /* ---- 금화 주머니 (가슴 왼쪽) ---- */
    S.limb(cx - 10.2, shY + 1.2, 1.5, cx - 8.4, shY + 8.0, 1.4, '#4a2e18');
    S.disc(cx - 8.6, shY + 11.2, 5.2, 4.4, (nx, ny) => sdTone(['#4a2c18', '#6d4526', '#8f5f34', '#b07f4c'], nx, ny));
    S.limb(cx - 11.6, shY + 8.4, 2.0, cx - 5.6, shY + 8.0, 2.0, '#3a2114');
    S.limb(cx - 11.4, shY + 8.2, 0.7, cx - 5.8, shY + 7.8, 0.7, '#d8b06a');
    // 금화
    S.disc(cx - 9.6, shY + 8.6, 1.7, 1.4, (nx, ny) => sdTone(SDC.gold, nx, ny));
    S.disc(cx - 7.8, shY + 8.0, 1.5, 1.2, (nx, ny) => sdTone(SDC.gold, nx, ny));
    S.dot(cx - 10.0, shY + 8.2, '#fff6b8');
    S.dot(cx - 8.2, shY + 7.6, '#fff6b8');

    /* ---- 벨트 ---- */
    S.rect(cx - 14.2, hipY - 1.6, 28.4, 3.0, SDC.belt[1]);
    S.rect(cx - 14.2, hipY - 1.6, 28.4, 0.9, SDC.belt[2]);
    S.rect(cx - 14.2, hipY + 0.9, 28.4, 0.7, SDC.belt[0]);
    S.disc(cx + 4.6, hipY - 0.2, 2.4, 2.0, (nx, ny) => sdTone(SDC.gold, nx, ny));
    S.rect(cx + 4.2, hipY - 0.9, 1.1, 1.6, '#8f6410');

    /* ---- 팔 ---- */
    // 오른팔 (화면 왼쪽) — 랜턴을 든 손
    const handL = { x: cx - 17.0, y: hipY - 8.4 + breath * 0.4 };
    S.limb(cx - 12.6, shY + 2.6, 3.9, cx - 15.0, hipY - 15.0, 3.3, (tt, ss) => sdToneS(shirt, ss));
    // 걷어 올린 소매 끝
    S.limb(cx - 14.6, hipY - 15.6, 3.3, cx - 15.2, hipY - 13.4, 3.2, '#cdc2a0');
    S.limb(cx - 15.2, hipY - 13.6, 3.0, handL.x, handL.y - 2.6, 2.8, (tt, ss) => sdToneS(skin, ss));
    S.disc(handL.x, handL.y, 3.2, 3.2, (nx, ny) => sdTone(skin, nx, ny));
    // 랜턴
    const lx = handL.x - 0.8, ly = handL.y + 8.6;
    S.limb(handL.x - 0.2, handL.y + 2.6, 0.9, lx + 1.6, ly - 4.2, 0.8, '#6b4324');
    S.rect(lx - 2.8, ly - 4.2, 6.0, 2.0, '#8a6134');
    S.rect(lx - 3.2, ly - 2.2, 6.8, 5.4, '#5c3b1c');
    S.rect(lx - 2.4, ly - 1.8, 5.4, 4.4, 'rgba(255,212,120,' + (0.66 + 0.2 * Math.sin(t * 4)).toFixed(2) + ')');
    S.disc(lx + 0.4, ly + 0.4, 1.7, 2.1, 'rgba(255,250,214,0.95)');
    S.rect(lx - 2.8, ly + 3.2, 6.0, 1.6, '#6b4324');
    S.dot(lx - 1.3, ly - 0.4, 'rgba(255,255,255,0.85)');
    // 왼팔 (화면 오른쪽) — 허리 옆에서 손을 살짝 든 인사
    const handR = { x: cx + 17.2, y: hipY - 9.6 + breath * 0.3 };
    S.limb(cx + 12.6, shY + 2.6, 3.9, cx + 15.2, hipY - 15.0, 3.3, (tt, ss) => sdToneS(shirt, ss));
    S.limb(cx + 14.8, hipY - 15.6, 3.3, cx + 15.4, hipY - 13.4, 3.2, '#cdc2a0');
    S.limb(cx + 15.4, hipY - 13.6, 3.0, handR.x, handR.y - 1.6, 2.8, (tt, ss) => sdToneS(skin, ss));
    S.disc(handR.x, handR.y, 3.2, 3.2, (nx, ny) => sdTone(skin, nx, ny));
    S.dot(handR.x + 2.0, handR.y - 1.6, skin[3]);

    /* ---- 목 / 얼굴 ---- */
    S.limb(cx + 0.4, shY - 2.6, 3.6, cx + 0.4, shY + 1.6, 4.4, (tt, ss) => sdToneS(skin, ss));
    // 뒷머리
    S.disc(hc.x, hc.y - 0.8, 14.0, 12.8, (nx, ny) => sdTone(HR, nx, ny));
    // 얼굴 (넓고 볼살 많은)
    S.poly(sdOvalPts(hc.x, hc.y + 1.8, 13.0, 12.0, 32, 0.08), (x, y) => {
      const nx = (x - hc.x) / 13.0, ny = (y - (hc.y + 1.8)) / 12.0;
      if (ny > 0.74 || nx < -0.84 || nx > 0.84) return skin[1];
      return skin[2];
    });
    // 겹 턱
    S.disc(hc.x, hc.y + 11.8, 7.6, 4.2, (nx, ny) => sdTone(skin, nx * 0.8, ny * 0.9));
    S.limb(hc.x - 5.2, hc.y + 10.2, 0.8, hc.x + 5.2, hc.y + 10.2, 0.8, 'rgba(168,106,69,0.32)');
    // 볼
    S.disc(hc.x - 10.2, hc.y + 5.2, 3.4, 2.8, 'rgba(226,140,110,0.32)');
    S.disc(hc.x + 10.2, hc.y + 5.2, 3.4, 2.8, 'rgba(226,140,110,0.32)');
    // 귀
    S.disc(hc.x - 12.8, hc.y + 3.4, 2.8, 3.2, (nx, ny) => sdTone(skin, nx, ny));
    S.disc(hc.x + 12.8, hc.y + 3.4, 2.8, 3.2, (nx, ny) => sdTone(skin, nx, ny));

    // 눈 (웃는 눈매의 갈색 눈)
    const eyeY = hc.y + 3.4;
    for (let e = 0; e < 2; e++) {
      const ex = hc.x + (e === 0 ? -6.0 : 6.0);
      if (blinking) {
        S.limb(ex - 3.0, eyeY + 0.9, 1.1, ex + 3.0, eyeY + 0.7, 1.1, '#2a1a10');
        S.dot(ex + 3.2, eyeY + 0.1, '#2a1a10');
        S.limb(ex - 3.4, eyeY - 3.6, 1.3, ex + 3.2, eyeY - 4.0, 1.3, '#1b1510');
        continue;
      }
      S.disc(ex, eyeY + 0.2, 2.7, 2.7, (nx, ny) => (ny < -0.6 ? '#f0e4d6' : '#fffdf8'));
      S.limb(ex - 2.2, eyeY + 2.3, 0.6, ex + 2.2, eyeY + 2.1, 0.6, 'rgba(140,86,56,0.4)');
      S.disc(ex + 0.1, eyeY + 0.3, 1.75, 2.2, (nx, ny) => (ny < -0.55 ? '#7a4a22' : (nx > 0.3 ? '#a06a30' : '#c08a44')));
      S.disc(ex + 0.1, eyeY + 0.4, 0.9, 1.2, '#241408');
      S.disc(ex - 0.8, eyeY - 1.0, 1.0, 1.1, '#ffffff');
      // 위 눈꺼풀 + 굵은 눈썹
      S.rect(ex - 3.2, Math.round(eyeY) - 3, 6.5, 1, '#2a1a10');
      S.dot(ex + 3.4, eyeY - 2.2, '#2a1a10');
      S.rect(ex - 3.2, Math.round(eyeY) - 5, 6.0, 1, '#2b231a');
      // 웃음 주름
      S.limb(ex + 3.4, eyeY + 1.2, 0.7, ex + 4.4, eyeY + 2.0, 0.6, 'rgba(168,106,69,0.5)');
    }
    // 코 (크고 둥근 코)
    S.disc(hc.x + 1.6, eyeY + 3.8, 3.4, 3.0, (nx, ny) => sdTone(skin, nx * 0.8, ny * 0.8));
    S.disc(hc.x + 1.6, eyeY + 3.4, 1.8, 1.3, 'rgba(196,124,86,0.5)');
    S.dot(hc.x + 0.4, eyeY + 4.6, 'rgba(150,86,58,0.65)');
    S.dot(hc.x + 2.8, eyeY + 4.6, 'rgba(150,86,58,0.55)');
    // 콧수염 (큰 팔자 · 끝이 말린)
    S.poly([[hc.x - 8.8, eyeY + 4.8], [hc.x - 4.2, eyeY + 4.4], [hc.x, eyeY + 5.4],
            [hc.x + 4.2, eyeY + 4.4], [hc.x + 8.8, eyeY + 4.8], [hc.x + 8.4, eyeY + 7.4],
            [hc.x + 4.4, eyeY + 8.2], [hc.x, eyeY + 7.6], [hc.x - 4.4, eyeY + 8.2],
            [hc.x - 8.4, eyeY + 7.4]], (x, y) => {
      const u = (x - hc.x) / 8.8;
      const v = (y - eyeY) / 9;
      return sdTone(['#0b0805', '#171009', '#2c231a', '#4a3c2e'], u * 0.5, (v - 0.55) * 1.2);
    });
    // 말린 수염 끝
    S.limb(hc.x - 7.8, eyeY + 8.0, 1.9, hc.x - 9.2, eyeY + 5.6, 1.4, '#171009');
    S.limb(hc.x + 7.8, eyeY + 8.0, 1.9, hc.x + 9.2, eyeY + 5.6, 1.4, '#171009');
    S.limb(hc.x - 5.8, eyeY + 5.2, 0.9, hc.x + 5.8, eyeY + 5.2, 0.9, 'rgba(88,70,52,0.5)');
    // 입 (크게 웃는 입)
    S.poly([[hc.x - 2.8, eyeY + 8.2], [hc.x + 2.8, eyeY + 8.2], [hc.x + 2.0, eyeY + 9.6],
            [hc.x - 2.0, eyeY + 9.6]], (x, y) => sdTone(['#5d211c', '#7d2f26', '#a8433a', '#d07060'], (x - hc.x) / 3, (y - eyeY) / 10));
    S.rect(hc.x - 1.6, eyeY + 8.2, 3.2, 0.7, '#fff6ec');
    S.limb(hc.x - 2.4, eyeY + 9.8, 0.8, hc.x + 2.4, eyeY + 9.6, 0.8, '#a8554c');

    // 곱슬머리 (앞) — 이마가 훤한 헤어라인
    const by = hc.y;
    S.poly([
      [hc.x - 14.2, by + 2.2], [hc.x - 13.4, by - 8.0], [hc.x - 8.4, by - 12.4],
      [hc.x - 0.6, by - 13.4], [hc.x + 8.0, by - 12.4], [hc.x + 13.6, by - 8.2],
      [hc.x + 14.4, by + 2.0], [hc.x + 12.8, by - 5.6], [hc.x + 9.6, by - 3.2],
      [hc.x + 6.4, by - 7.4], [hc.x + 2.0, by - 4.6], [hc.x - 2.4, by - 7.8],
      [hc.x - 6.4, by - 4.4], [hc.x - 10.0, by - 7.2], [hc.x - 12.6, by - 3.4]
    ], (x, y) => {
      const u = (x - hc.x) / 14.2;
      const v = (y - (by - 13.4)) / 14;
      return sdTone(HR, u * 0.5, (v - 0.42) * 1.0);
    });
    // 곱슬 컬 (이마 위 · 관자놀이)
    S.disc(hc.x - 7.0, by - 8.4, 3.2, 2.2, (nx, ny) => sdTone([HR[1], HR[2], '#3a3024', '#5d5040'], nx, ny));
    S.disc(hc.x + 3.4, by - 9.6, 3.0, 2.0, (nx, ny) => sdTone([HR[1], HR[2], '#3a3024', '#5d5040'], nx, ny));
    S.disc(hc.x + 9.8, by - 5.6, 2.6, 2.0, (nx, ny) => sdTone([HR[1], HR[2], '#3a3024', '#5d5040'], nx, ny));
    S.limb(hc.x - 11.0, by - 10.0, 0.9, hc.x - 4.6, by - 12.2, 0.9, 'rgba(93,80,64,0.45)');
    // 구레나룻 컬
    S.disc(hc.x - 13.4, by + 3.6, 2.6, 3.2, (nx, ny) => sdTone(HR, nx, ny));
    S.disc(hc.x + 13.6, by + 3.4, 2.6, 3.2, (nx, ny) => sdTone(HR, nx, ny));
    S.disc(hc.x - 13.8, by + 1.0, 2.0, 2.2, (nx, ny) => sdTone([HR[1], HR[2], '#3a3024', '#5d5040'], nx, ny));
    S.disc(hc.x + 14.0, by + 0.8, 2.0, 2.2, (nx, ny) => sdTone([HR[1], HR[2], '#3a3024', '#5d5040'], nx, ny));
  } else {
    /* ============================================================
       4단계 — 확장 맵 현지 NPC 폴백 도트 (시트 로드 실패 시)
         · 별지기 · 등대지기 · 우편배달부 · 태엽장이 네 사람의 색만 바꾼 공통 몸
       ============================================================ */
    const palette = REGION_NPC_PALETTE[npc.type] || REGION_NPC_PALETTE.starwatcher;
    const skin = P4('#c08a68', '#e6b995', '#f9d8bb', '#fff4e6');
    const hair = P4(palette.hair[0], palette.hair[1], palette.hair[2], palette.hair[3]);
    const robe = P4(palette.robe[0], palette.robe[1], palette.robe[2], palette.robe[3]);
    const hc = { x: cx + 0.3, y: 26.5 + bob * 0.8 };
    const shY = 47 + bob;
    const hipY = 62.5 + bob;

    /* 신발 */
    S.poly([[cx - 6.6, gY - 3.4], [cx - 1.2, gY - 3.4], [cx - 1.4, gY - 0.4], [cx - 7.0, gY - 0.4]],
      (x, y) => sdTone(SDC.bootB, 0.2, 0.5));
    S.poly([[cx + 1.2, gY - 3.4], [cx + 6.6, gY - 3.4], [cx + 7.0, gY - 0.4], [cx + 1.4, gY - 0.4]],
      (x, y) => sdTone(SDC.boot, 0.2, 0.5));

    /* 망토·옷자락 (아래로 퍼짐) */
    S.poly([[cx - 8.6, hipY - 8], [cx + 8.6, hipY - 8], [cx + 12.6, gY - 2.2], [cx - 12.6, gY - 2.2]], (x, y) => {
      const u = (x - cx) / 12.6;
      const v = (y - hipY) / 22;
      return sdTone(robe, u * 0.9, (v - 0.42) * 1.0);
    });
    S.limb(cx - 5.2, hipY - 6, 0.7, cx - 6.6, gY - 3.0, 0.7, 'rgba(0,0,0,0.18)');
    S.limb(cx + 5.2, hipY - 6, 0.7, cx + 6.8, gY - 3.0, 0.7, 'rgba(0,0,0,0.18)');
    S.rect(cx - 12.6, gY - 3.0, 25.2, 1.0, palette.trim);

    /* 상체 */
    S.poly([[cx - 8.0, shY + 0.8], [cx + 8.0, shY + 0.8], [cx + 8.4, hipY - 5], [cx - 8.4, hipY - 5]], (x, y) => {
      const u = (x - cx) / 8.4;
      const v = (y - shY) / 18;
      return sdTone(robe, u * 0.85, (v - 0.42) * 1.0);
    });
    S.limb(cx - 5.0, shY + 1.2, 0.8, cx, hipY - 6, 0.8, 'rgba(0,0,0,0.22)');
    S.limb(cx, hipY - 6, 0.8, cx + 5.0, shY + 1.2, 0.8, 'rgba(0,0,0,0.22)');
    /* 목 스카프 · 목걸이 */
    S.limb(cx - 7.4, shY + 0.4, 2.0, cx + 7.4, shY + 0.4, 2.0, palette.scarf);
    /* 팔 */
    S.limb(cx - 8.2, shY + 3.0, 2.4, cx - 9.6, hipY - 1.5, 2.2, (tt, ss) => sdToneS(robe, ss));
    S.limb(cx + 8.2, shY + 3.0, 2.4, cx + 9.8, hipY - 2.0, 2.2, (tt, ss) => sdToneS(robe, ss));
    S.disc(cx - 9.8, hipY - 1.0, 2.2, 2.2, (nx, ny) => sdTone(skin, nx, ny));
    S.disc(cx + 10.0, hipY - 1.5, 2.2, 2.2, (nx, ny) => sdTone(skin, nx, ny));

    /* 머리 */
    S.disc(hc.x, hc.y, 9.0, 8.6, (nx, ny) => sdTone(skin, nx * 0.7, ny));
    /* 머리카락 · 모자 */
    S.disc(hc.x, hc.y - 3.4, 9.8, 7.6, (nx, ny) => sdTone(hair, nx, ny));
    S.poly([[hc.x - 9.6, hc.y - 3.0], [hc.x - 8.0, hc.y + 8.6], [hc.x - 4.4, hc.y + 3.4], [hc.x - 5.2, hc.y - 3.6]],
      (x, y) => sdTone(hair, (x - hc.x + 8) / 4, 0));
    S.poly([[hc.x + 9.4, hc.y - 3.6], [hc.x + 7.6, hc.y + 8.0], [hc.x + 4.2, hc.y + 3.0], [hc.x + 5.0, hc.y - 3.8]],
      (x, y) => sdTone(hair, (x - hc.x - 8) / 4, 0));
    if (palette.hood) {
      S.disc(hc.x, hc.y - 7.2, 10.4, 4.6, (nx, ny) => sdTone(robe, nx, ny));
      S.rect(hc.x - 10.4, hc.y - 8.4, 20.8, 1.2, palette.trim);
    }
    /* 눈 */
    const eyeY = hc.y + 0.4;
    if (blinking) {
      S.limb(hc.x - 5.0, eyeY, 0.8, hc.x - 1.6, eyeY, 0.8, '#3a2a20');
      S.limb(hc.x + 1.6, eyeY, 0.8, hc.x + 5.0, eyeY, 0.8, '#3a2a20');
    } else {
      S.disc(hc.x - 3.4, eyeY, 1.5, 1.9, '#33231b');
      S.disc(hc.x + 3.4, eyeY, 1.5, 1.9, '#33231b');
      S.dot(hc.x - 3.9, eyeY - 0.7, '#fffdf3');
      S.dot(hc.x + 2.9, eyeY - 0.7, '#fffdf3');
    }
    S.limb(hc.x - 1.6, hc.y + 5.0, 0.7, hc.x + 1.6, hc.y + 5.0, 0.7, 'rgba(120,70,60,0.75)');
    S.disc(hc.x - 6.0, hc.y + 3.4, 1.5, 1.0, 'rgba(255,150,150,0.35)');
    S.disc(hc.x + 6.0, hc.y + 3.4, 1.5, 1.0, 'rgba(255,150,150,0.35)');
    /* 소품 — 지팡이 · 등불 · 가방 · 태엽 열쇠 */
    if (palette.prop === 'telescope') {
      S.limb(cx + 10.4, hipY - 3.0, 1.6, cx + 14.0, shY - 1.0, 1.6, '#c9a24a');
      S.disc(cx + 14.2, shY - 1.6, 1.9, 1.9, '#e8d08a');
    } else if (palette.prop === 'lantern') {
      S.limb(cx + 11.0, hipY - 5.0, 0.7, cx + 11.0, hipY + 1.0, 0.7, '#7a5a2a');
      S.disc(cx + 11.0, hipY + 3.4, 3.0, 3.4, (nx, ny) => sdTone(['#2f4a44', '#4a7a6a', '#7ac0a8', '#c8f0e0'], nx, ny));
      S.disc(cx + 11.0, hipY + 3.2, 1.4, 1.7, 'rgba(180,255,230,0.85)');
    } else if (palette.prop === 'satchel') {
      S.limb(cx - 8.6, shY + 2.0, 0.9, cx + 6.6, hipY - 2.0, 0.9, '#6a4322');
      S.poly([[cx + 3.6, hipY - 4.0], [cx + 11.0, hipY - 3.2], [cx + 10.4, hipY + 2.8], [cx + 4.0, hipY + 2.2]],
        (x, y) => sdTone(['#5a3a1c', '#7a5228', '#a0743c', '#c89a5a'], (x - cx - 7) / 4, (y - hipY) / 3));
      S.rect(cx + 4.4, hipY - 4.6, 6.2, 1.0, '#f4e8cc');
    } else {
      S.limb(cx - 10.6, hipY - 2.0, 1.5, cx - 15.0, shY + 1.0, 1.5, '#c9a24a');
      S.disc(cx - 15.6, shY + 0.2, 3.4, 3.4, (nx, ny) => sdTone(['#8a6a24', '#c9a24a', '#e8d08a', '#fff2c8'], nx, ny));
      S.disc(cx - 15.6, shY + 0.2, 1.4, 1.4, '#5a4418');
    }
  }
  S.outline(SDC.dark, 1, 1);
  S.meta = { cx: cx };
  return S;
}

/* ============================================================
   은동이 — 1px 고해상도 SD 도트 스프라이트
   발끝 y=52, 중심 x=40 기준. pet의 물리 좌표에는 손대지 않는다.
   ============================================================ */
function sd_pet(pet, t) {
  const S = sdNew(80, 58);
  const now = Number.isFinite(t) ? t : 0;
  const run = Math.abs(pet.vx || 0) > 22 && pet.onGround;
  const ph = pet.walkPhase || 0;
  const barkK = Math.max(0, Math.min(1, (pet.barkTimer || 0) / 0.5));
  const happy = pet.happy > 0;
  const blink = Math.sin(now * 1.5 + 0.7) > 0.975;
  const airborne = !pet.onGround;
  const offsetY = (run
    ? -Math.round(Math.abs(Math.sin(ph)) * 2)
    : Math.round(Math.sin(now * 2.3) * 0.5)) - Math.round(barkK * 1.5);
  const hx = 48;                       // 머리 중심
  const hy = 19 + (barkK > 0 ? -Math.round(barkK * 1.2) : 0) + (run ? Math.round(Math.sin(ph * 2) * 0.6) : 0);
  const wag = Math.sin(now * (run ? 15 : 6.2)) * (run ? 2.2 : 1.2);
  const fur = SDC.petFur;
  const furSh = SDC.petFurShade;
  const brown = SDC.petBrown;

  /* ---------- 꼬리 (위로 말림, 끝은 갈색) ---------- */
  S.limb(26.0, 33.0, 3.5, 20.2, 26.4 + wag * 0.3, 3.3, (tt, ss) => sdTone(furSh, ss * 0.8, 0.1));
  S.limb(20.2, 26.4 + wag * 0.3, 3.3, 17.6, 20.0 + wag * 0.8, 2.8, (tt, ss) => sdTone(fur, ss * 0.8, -0.1));
  S.disc(17.4, 19.6 + wag * 0.8, 2.8, 2.8, (nx, ny) => sdTone(brown, nx, ny));

  /* ---------- 다리 ---------- */
  function drawLeg(hipX, phase, near) {
    const stride = run ? Math.sin(ph + phase) * 3.2 : (airborne ? Math.sin(phase) * 1.3 : 0);
    const lift = run ? Math.max(0, Math.cos(ph + phase)) * 2.1 : (airborne ? 1.8 : 0);
    const footX = hipX + stride;
    const footY = 49.6 - lift;
    const p = near ? fur : furSh;
    S.limb(hipX, 40.5, 3.0, footX, footY - 1.4, 2.4, (tt, ss) => sdToneS(p, ss));
    S.disc(footX + 0.6, footY, 3.4, 2.4, (nx, ny) => sdTone(p, nx, ny));
  }
  drawLeg(28.5, Math.PI, false);
  drawLeg(42.0, 0, false);

  /* ---------- 몸통 ---------- */
  S.disc(34.5, 36.5, 13.6, 9.6, (nx, ny) => sdTone(fur, nx, ny));
  S.disc(41.5, 39.0, 8.0, 7.6, (nx, ny) => sdTone(fur, nx, ny));
  S.disc(27.0, 37.5, 8.2, 8.8, (nx, ny) => sdTone(furSh, nx, ny));
  /* 등 패치 */
  S.poly([[23, 34.5], [26.5, 29.5], [33.5, 28.5], [39, 30.5], [39.5, 35],
          [34.5, 39.5], [27, 39.5], [23.5, 37]], (x, y) =>
    sdTone(brown, (x - 31) / 8, (y - 33) / 7));

  /* ---------- 줄무늬 티셔츠 ---------- */
  S.poly([[32.5, 30], [38.5, 27.5], [45, 29], [48, 34], [47, 41.5],
          [42.5, 44.5], [34, 44], [31.5, 40]], (x, y) =>
    sdTone(SDC.petShirt, (x - 39) / 9, (y - 35) / 8));
  const stripes = [
    { y: 30.5, x: 35.5, w: 11, p: SDC.petStripeRed },
    { y: 33, x: 33.5, w: 14.5, p: SDC.petStripeGold },
    { y: 35.5, x: 33, w: 15, p: SDC.petStripeBlue },
    { y: 38, x: 33.5, w: 13.5, p: SDC.petStripeGreen }
  ];
  for (let i = 0; i < stripes.length; i++) {
    const b = stripes[i];
    S.rect(b.x, b.y, b.w, 2, b.p[2]);
    S.rect(b.x + 1, b.y, b.w - 2, 1, b.p[3]);
  }
  S.limb(34.5, 42.5, 0.8, 46, 42.8, 0.8, SDC.petShirt[0]);

  /* ---------- 가까운 쪽 다리 ---------- */
  drawLeg(32.0, 0, true);
  drawLeg(44.5, Math.PI, true);

  /* ---------- 머리 ---------- */
  S.disc(hx, hy, 10.2, 9.8, (nx, ny) => sdTone(fur, nx, ny));

  /* ---------- 접힌 귀 (머리 위 좌우에서 바깥으로 축 처짐) ---------- */
  S.poly([[hx - 2.6, hy - 9.4], [hx - 8.6, hy - 8.6], [hx - 11.6, hy - 5.0],
          [hx - 11.8, hy + 0.6], [hx - 10.0, hy + 3.4], [hx - 7.4, hy + 1.6],
          [hx - 6.2, hy - 3.0], [hx - 4.4, hy - 6.6]], (x, y) =>
    sdTone(brown, (x - hx + 9) / 3.2, (y - hy) / 6));
  S.poly([[hx + 2.6, hy - 9.4], [hx + 8.8, hy - 8.6], [hx + 11.8, hy - 5.0],
          [hx + 12.0, hy + 0.6], [hx + 10.2, hy + 3.4], [hx + 7.6, hy + 1.6],
          [hx + 6.4, hy - 3.0], [hx + 4.6, hy - 6.6]], (x, y) =>
    sdTone(brown, (x - hx - 9) / 3.2, (y - hy) / 6));
  /* 귀와 머리 경계를 1px 어둡게 */
  S.limb(hx + 5.4, hy - 7.6, 0.55, hx + 6.2, hy - 1.0, 0.55, SDC.petBrown[0]);
  S.limb(hx + 6.2, hy - 1.0, 0.55, hx + 6.6, hy + 1.6, 0.55, SDC.petBrown[0]);
  S.poly([[hx - 6.0, hy - 7.2], [hx - 9.2, hy - 6.0], [hx - 10.3, hy - 2.6],
          [hx - 9.4, hy + 0.6], [hx - 7.9, hy - 0.8], [hx - 7.3, hy - 4.2]], (x, y) =>
    sdTone(SDC.petEarInner, (x - hx + 8) / 1.8, (y - hy) / 4));
  S.poly([[hx + 6.2, hy - 7.2], [hx + 9.4, hy - 6.0], [hx + 10.5, hy - 2.6],
          [hx + 9.6, hy + 0.6], [hx + 8.1, hy - 0.8], [hx + 7.5, hy - 4.2]], (x, y) =>
    sdTone(SDC.petEarInner, (x - hx - 8) / 1.8, (y - hy) / 4));

  /* ---------- 주둥이 ---------- */
  S.disc(hx + 5.5, hy + 5.0, 4.3, 3.2, (nx, ny) => sdTone(fur, nx * 0.7, ny));
  S.disc(hx + 6.3, hy + 5.4, 2.9, 2.3, (nx, ny) => sdTone(fur, nx, ny));
  /* 코 */
  S.disc(hx + 7.8, hy + 2.9, 2.0, 1.5, '#3b2720');
  S.dot(hx + 7.2, hy + 2.4, '#96736a');

  /* ---------- 눈 ---------- */
  const eyeY = hy - 2.0;
  function eye(ex, w, h) {
    if (happy) {
      S.limb(ex - w * 0.6, eyeY + 0.9, 0.8, ex, eyeY - 1.4, 0.8, '#3a2a20');
      S.limb(ex, eyeY - 1.4, 0.8, ex + w * 0.6, eyeY + 0.9, 0.8, '#3a2a20');
      return;
    }
    if (blink) {
      S.limb(ex - w * 0.6, eyeY + 0.3, 0.85, ex + w * 0.6, eyeY + 0.3, 0.85, '#3a2a20');
      return;
    }
    S.disc(ex, eyeY, w, h, '#33231b');
    S.disc(ex - w * 0.3, eyeY - h * 0.34, 1.1, 1.15, '#fffdf3');
    S.disc(ex + w * 0.32, eyeY + h * 0.34, 0.6, 0.64, '#ffffff');
  }
  eye(hx - 2.9, 1.7, 2.1);
  eye(hx + 2.7, 1.95, 2.35);

  /* ---------- 볼터치 · 입 ---------- */
  S.disc(hx - 5.0, hy + 2.2, 1.85, 1.15, 'rgba(255,150,150,0.45)');
  if (barkK > 0) {
    S.disc(hx + 6.4, hy + 8.0, 2.4, 2.6, '#4d241f');
    S.rect(hx + 5.3, hy + 6.6, 2.2, 1, '#fff4df');
    S.disc(hx + 6.5, hy + 8.8, 1.35, 0.95, '#f37d88');
    S.limb(hx + 13.4, hy - 1.4, 0.6, hx + 15.0, hy + 0.2, 0.6, '#fff6c4');
    S.limb(hx + 14.0, hy - 3.8, 0.6, hx + 16.8, hy - 0.4, 0.6, '#ffe9a6');
    S.dot(hx + 17.1, hy - 4.6, '#ffffff');
  } else if (happy) {
    S.limb(hx + 5.4, hy + 6.6, 0.7, hx + 7.2, hy + 7.4, 0.75, '#733628');
    S.limb(hx + 7.2, hy + 7.4, 0.7, hx + 8.8, hy + 6.4, 0.7, '#733628');
    S.disc(hx + 7.4, hy + 8.1, 1.05, 0.8, '#f37d88');
  } else {
    S.limb(hx + 5.6, hy + 6.7, 0.62, hx + 7.2, hy + 7.1, 0.62, '#7d5138');
    S.limb(hx + 7.2, hy + 7.1, 0.62, hx + 8.8, hy + 6.3, 0.62, '#7d5138');
  }

  /* ---------- 스카프 · 인식표 ---------- */
  S.limb(hx - 6.4, hy + 9.2, 1.9, hx + 1.4, hy + 11.6, 2.1, (tt, ss) => sdToneS(SDC.petScarf, ss));
  S.poly([[hx - 2.0, hy + 10.8], [hx + 1.4, hy + 11.6], [hx + 0.4, hy + 16.2],
          [hx - 1.8, hy + 14.6]], (x, y) =>
    sdTone(SDC.petScarf, (x - hx) / 2, (y - hy - 12.5) / 3));
  S.disc(hx - 0.2, hy + 14.6, 1.8, 2.1, (nx, ny) => sdTone(SDC.petGold, nx, ny));
  S.dot(hx - 0.8, hy + 13.7, '#fff6c4');

  S.meta = { run: run, barkK: barkK, offsetY: offsetY };
  return S;
}

/* 스프라이트 기준점: 발끝 y=SD_ANCHOR_Y, 중심 x=SD_ANCHOR_X */
const SD_ANCHOR_X = 60;
const SD_ANCHOR_Y = 84;
const SD_PET_ANCHOR_X = 40;
const SD_PET_ANCHOR_Y = 52;
const SD_NPC_CACHE = {};

const Art = {
  scenery: {},
  images: {},

  assetUrl(key) { return ART_ASSETS[key] || ''; },

  /* 이름표·체력바 높이 보정 — 시트 캐릭터는 모자끝이 기존 도트보다 살짝 높다 */
  playerTagLift() {
    return PlayerSheet.hasReadyImage() ? 12 : 0;
  },

  /* 시트 경로에서 이름표와 상호작용 힌트를 올린다
     — 시트 NPC 머리 꼭대기가 y-84 근처라 이름표는 8px, 힌트는 이름표 위로 24px */
  npcTagLift(npc) {
    return NpcSheet.readyImage(npc && npc.type) ? 8 : 0;
  },

  npcHintLift(npc) {
    return NpcSheet.readyImage(npc && npc.type) ? 24 : 0;
  },

  petTagLift() {
    return PetSheet.readyImage() ? 6 : 0;
  },

  petBarkLift() {
    return PetSheet.readyImage() ? 26 : 16;
  },

  preload() {
    PlayerSheet.load();
    NpcSheet.load();
    PetSheet.load();
    TownSheet.load();
    TileArt.load();
    if (typeof Image === 'undefined') return;
    for (const key of Object.keys(ART_ASSETS)) {
      if (this.images[key]) continue;
      const img = new Image();
      img.decoding = 'async';
      img.src = ART_ASSETS[key];
      this.images[key] = img;
    }
  },

  image(key) {
    const img = this.images[key];
    return (img && img.complete && img.naturalWidth > 0) ? img : null;
  },

  /* 원화 배경이 준비된 맵인가 (원화에 이미 집·마을이 그려져 있음) */
  hasArtBackground(map) {
    return !!this.image('bg-' + (map.bgArt || map.id));
  },

  /* ============================================================
     배경 요소 생성 (맵별 1회)
     ============================================================ */
  ensureScenery(map) {
    if (this.scenery[map.id]) return this.scenery[map.id];
    const rng = seededRng(map.seed || 7);
    const W = map.width;
    const night = !!map.night;
    const sc = {
      clouds: [], clouds2: [], stars: [],
      ridgeFar: [], ridgeMid: [], forestFar: [], forestNear: [],
      trees: [], tufts: [], flowers: [], bushes: [], leaves: [], fireflies: [],
      pebbles: [], glowMush: [], grassFringe: [],
      skyGrad: null, skyCtx: null, soilGrad: null, soilCtx: null, fogGrad: null, fogCtx: null
    };

    if (night) {
      for (let i = 0; i < 90; i++) {
        sc.stars.push({ x: rng() * GAME_W, y: 8 + rng() * 250, s: rng() < 0.14 ? 2.4 : 1.5, ph: rng() * 6.28, sp: 0.7 + rng() * 1.9 });
      }
    }
    // 구름 2레이어
    for (let i = 0; i < 10; i++) {
      sc.clouds.push({ x: rng() * (W + 900) - 300, y: 22 + rng() * 120, s: 0.6 + rng() * 0.8, sp: 3 + rng() * 5, ph: rng() * 6.28 });
    }
    for (let i = 0; i < 7; i++) {
      sc.clouds2.push({ x: rng() * (W + 1000) - 420, y: 64 + rng() * 86, s: 1.0 + rng() * 0.9, sp: 2 + rng() * 3.5, ph: rng() * 6.28 });
    }
    // 원경 산맥 (0.22x)
    for (let i = 0; i < 13; i++) {
      sc.ridgeFar.push({ x: -220 + i * 232 + rng() * 90, w: 300 + rng() * 210, h: 95 + rng() * 85 });
    }
    // 중경 산맥 (0.34x)
    for (let i = 0; i < 15; i++) {
      sc.ridgeMid.push({ x: -180 + i * 202 + rng() * 80, w: 240 + rng() * 170, h: 62 + rng() * 66 });
    }
    // 숲 실루엣 2겹 (0.42x / 0.5x)
    const nFar = Math.ceil((W + 560) / 54);
    for (let i = 0; i < nFar; i++) {
      sc.forestFar.push({ x: -140 + i * 54 + rng() * 30, h: 40 + rng() * 36, kind: rng() < 0.55 ? 'pine' : 'round', ph: rng() * 6.28 });
    }
    const nNear = Math.ceil((W + 460) / 80);
    for (let i = 0; i < nNear; i++) {
      sc.forestNear.push({ x: -110 + i * 80 + rng() * 42, h: 58 + rng() * 46, kind: rng() < 0.45 ? 'pine' : 'round', ph: rng() * 6.28 });
    }
    // 근경 나무
    for (let i = 0; i < Math.floor(W / 150); i++) {
      sc.trees.push({ x: 40 + rng() * (W - 80), s: 0.7 + rng() * 0.7, kind: rng() < 0.45 ? 'maple' : 'green', ph: rng() * 6.28 });
    }
    // 잔디 / 꽃 / 덤불
    for (let i = 0; i < Math.floor(W / 17); i++) {
      sc.tufts.push({ x: rng() * W, h: 4 + rng() * 7, tone: rng(), ph: rng() * 6.28, n: rng() < 0.35 ? 3 : 2 });
    }
    for (let i = 0; i < Math.floor(W / 78); i++) {
      sc.flowers.push({ x: rng() * W, c: pick(['#ff7fa3', '#ffd75e', '#c58cff', '#ffffff', '#ff9e5e']), h: 6 + rng() * 7, ph: rng() * 6.28, n: rng() < 0.5 ? 4 : 5 });
    }
    for (let i = 0; i < Math.floor(W / 235); i++) {
      sc.bushes.push({ x: rng() * W, s: 0.7 + rng() * 0.6, ph: rng() * 6.28 });
    }
    for (let i = 0; i < Math.floor(W / 190); i++) {
      sc.pebbles.push({ x: rng() * W, s: 0.6 + rng() * 0.9 });
    }
    // 지면 앞 잔디 프린지
    for (let i = 0; i < Math.floor(W / 26); i++) {
      sc.grassFringe.push({ x: rng() * W, h: 3 + rng() * 6, tone: rng(), ph: rng() * 6.28 });
    }
    // 떠다니는 단풍잎
    for (let i = 0; i < 36; i++) {
      sc.leaves.push({ x: rng() * W, y: rng() * 430, sp: 12 + rng() * 24, ph: rng() * 6.28, s: 0.8 + rng() * 1.5, sway: 14 + rng() * 24, tone: rng(), spin: 0.8 + rng() * 1.8 });
    }
    // 반딧불이 (밤)
    for (let i = 0; i < 24; i++) {
      sc.fireflies.push({ x: rng() * W, y: 170 + rng() * 260, ph: rng() * 6.28, sp: 0.35 + rng() * 0.8, s: 0.8 + rng() * 1.2 });
    }
    // 밤 숲의 발광 버섯
    if (night) {
      for (let i = 0; i < Math.floor(W / 150); i++) {
        sc.glowMush.push({ x: rng() * W, s: 0.6 + rng() * 0.8, ph: rng() * 6.28, c: rng() < 0.5 ? '#8ef0d0' : '#c8a8ff' });
      }
    }

    this.scenery[map.id] = sc;
    return sc;
  },

  /* ============================================================
     하늘 · 해/달 · 구름 · 산맥 · 숲 실루엣
     ============================================================ */
  drawBackground(ctx, map, cam, t) {
    /* 3번 — 오두막 안: 벽지·마룻바닥·창문을 절차적으로 그린다 */
    if (map.id === 'home_room') {
      this.drawHomeRoomBackground(ctx, map, cam, t);
      return;
    }
    const sc = this.ensureScenery(map);
    const night = !!map.night;

    /* 생성 원화가 준비돼 있으면 원화 배경 + 톤 보정으로 그린다 */
    const artBg = this.image('bg-' + (map.bgArt || map.id));
    if (artBg) {
      this.drawArtBackground(ctx, map, cam, t, artBg, sc, night);
      return;
    }

    let sky = sc.skyGrad;
    if (!sky || sc.skyCtx !== ctx) {
      sky = ctx.createLinearGradient(0, 0, 0, VIEW_BOTTOM);
      const cols = map.sky || ['#7fc8f2', '#bfe9ff', '#e8f8ff'];
      sky.addColorStop(0, cols[0]);
      sky.addColorStop(0.55, cols[1]);
      sky.addColorStop(1, cols[2] || cols[1]);
      sc.skyGrad = sky; sc.skyCtx = ctx;
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, GAME_W, VIEW_BOTTOM);

    // 별 (밤)
    if (night) {
      for (const s of sc.stars) {
        const a = 0.25 + 0.75 * Math.abs(Math.sin(t * s.sp + s.ph));
        ctx.globalAlpha = a * 0.9;
        pxRect(ctx, s.x, s.y, s.s, s.s, '#dff2ff');
      }
      ctx.globalAlpha = 1;
    }

    if (map.coastArt) {
      this.drawCoastBackground(ctx, map, cam, t, sc, night);
      return;
    }

    this.drawSunMoon(ctx, map, t, night);

    // 별빛 고원의 오로라
    if (map.aurora) {
      ctx.save();
      for (let band = 0; band < 3; band++) {
        const ph = t * 0.22 + band * 1.9;
        ctx.globalAlpha = 0.1 + 0.05 * Math.sin(ph * 1.3);
        const cols = ['#8fe8d8', '#a8b8ff', '#c8a8ff'];
        ctx.fillStyle = cols[band];
        ctx.beginPath();
        const yBase = 96 + band * 34;
        ctx.moveTo(-40, yBase);
        for (let x = 0; x <= GAME_W + 40; x += 60) {
          const yy = yBase + Math.sin(x * 0.006 + ph) * 26 + Math.sin(x * 0.017 + ph * 1.7) * 8;
          ctx.lineTo(x, yy);
        }
        for (let x = GAME_W + 40; x >= -40; x -= 60) {
          const yy = yBase + 54 + Math.sin(x * 0.005 + ph * 0.8) * 22;
          ctx.lineTo(x, yy);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 원경 구름 (0.09x)
    for (const c of sc.clouds2) {
      let x = c.x - cam.x * 0.09 + Math.sin(t * 0.05 + c.ph) * 10;
      const span = map.width + 1000;
      x = ((x % span) + span) % span - 420;
      if (x < -320 || x > GAME_W + 320) continue;
      this.cloud(ctx, x, c.y, c.s, night ? ['#3a4c60', '#465a70', '#2c3a4c'] : ['#ffffff', '#f2fbff', '#d6ecfa']);
    }

    // 원경 산맥 (0.22x)
    const farBase = 412;
    for (const r of sc.ridgeFar) {
      const x = r.x - cam.x * 0.22;
      if (x < -520 || x > GAME_W + 520) continue;
      this.ridge(ctx, x, farBase, r.w, r.h, night ? (map.ridgeFar || '#24424c') : (map.ridgeFarLight || '#b6dccd'), night ? '#2f5560' : '#cfeade');
    }

    // 중경 구름 (0.16x)
    for (const c of sc.clouds) {
      let x = c.x - cam.x * 0.16 + Math.sin(t * 0.08 + c.ph) * 8;
      const span = map.width + 900;
      x = ((x % span) + span) % span - 300;
      if (x < -280 || x > GAME_W + 280) continue;
      this.cloud(ctx, x, c.y, c.s, night ? ['#31435a', '#3b4e66', '#263548'] : ['#ffffff', '#eef9ff', '#cfe8f7']);
    }

    // 중경 산맥 (0.34x)
    const midBase = 438;
    for (const r of sc.ridgeMid) {
      const x = r.x - cam.x * 0.34;
      if (x < -460 || x > GAME_W + 460) continue;
      this.ridge(ctx, x, midBase, r.w, r.h, night ? (map.ridgeMid || '#17313a') : (map.ridgeMid || '#8cc4a9'), night ? '#22434b' : '#a8dcc0');
    }

    // 숲 실루엣 (0.42x) — 멀리 깔리는 어두운 나무선
    const forestFarColor = night ? '#13282c' : '#5aa17c';
    const forestFarHi = night ? '#1b3439' : '#7fc39a';
    for (const f of sc.forestFar) {
      const x = f.x - cam.x * 0.42;
      if (x < -60 || x > GAME_W + 60) continue;
      if (f.kind === 'pine') this.pineSil(ctx, x, 462, f.h, forestFarColor, forestFarHi);
      else this.roundSil(ctx, x, 462, f.h, forestFarColor, forestFarHi);
    }

    // 안개
    let fog = sc.fogGrad;
    if (!fog || sc.fogCtx !== ctx) {
      fog = ctx.createLinearGradient(0, 300, 0, 470);
      fog.addColorStop(0, 'rgba(255,255,255,0)');
      fog.addColorStop(0.6, night ? 'rgba(150,200,190,0.10)' : 'rgba(255,255,255,0.22)');
      fog.addColorStop(1, map.fog || 'rgba(240,255,240,0.55)');
      sc.fogGrad = fog; sc.fogCtx = ctx;
    }
    ctx.fillStyle = fog;
    ctx.fillRect(0, 300, GAME_W, 172);

    // 숲 실루엣 (0.5x)
    const forestNearColor = night ? '#0f2226' : '#428a63';
    const forestNearHi = night ? '#173034' : '#62ab7d';
    for (const f of sc.forestNear) {
      const x = f.x - cam.x * 0.5;
      if (x < -70 || x > GAME_W + 70) continue;
      if (f.kind === 'pine') this.pineSil(ctx, x, 466, f.h, forestNearColor, forestNearHi);
      else this.roundSil(ctx, x, 466, f.h, forestNearColor, forestNearHi);
    }

    // 근경 언덕 (0.6x)
    for (const h of sc.ridgeMid) {
      const x = h.x * 1.12 + 40 - cam.x * 0.6;
      if (x < -420 || x > GAME_W + 420) continue;
      this.hill(ctx, x, 474, h.w * 0.62, h.h * 0.34, night ? '#123029' : (map.hillMid || '#8cc9ab'));
    }

    // 근경 나무 (0.7x)
    for (const tr of sc.trees) {
      const x = tr.x - cam.x * 0.7;
      if (x < -140 || x > GAME_W + 140) continue;
      this.tree(ctx, x, 452, tr.s * 0.85, tr.kind, t, tr.ph);
    }

    // 숲 속 빛줄기 (낮)
    if (!night) {
      ctx.save();
      ctx.globalAlpha = 0.045 + 0.012 * Math.sin(t * 0.4);
      ctx.fillStyle = '#fff8d0';
      for (let i = 0; i < 3; i++) {
        const bx = 180 + i * 290 - (cam.x * 0.15) % 320;
        ctx.beginPath();
        ctx.moveTo(bx, 120);
        ctx.lineTo(bx + 38, 120);
        ctx.lineTo(bx + 150, 470);
        ctx.lineTo(bx + 70, 470);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 환경 파티클
    this.drawAmbient(ctx, map, cam, t, sc, night);

    // 보스맵 비네트
    if (night) {
      ctx.save();
      const vg = ctx.createRadialGradient(GAME_W / 2, 220, 90, GAME_W / 2, 220, 560);
      vg.addColorStop(0, 'rgba(16,36,34,0.02)');
      vg.addColorStop(1, 'rgba(4,12,14,0.62)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, GAME_W, VIEW_BOTTOM);
      ctx.restore();
    }
  },

  /* 바다·안개·난파선 실루엣을 시차 레이어로 그린다 */
  drawCoastBackground(ctx, map, cam, t, sc, night) {
    this.drawSunMoon(ctx, map, t, night);
    const waterY = 226;
    const far = night ? '#182b3b' : '#557987';
    const mid = night ? '#244352' : '#6b9298';
    const near = night ? '#34535e' : '#86a9a5';
    pxRect(ctx, 0, waterY, GAME_W, VIEW_BOTTOM - waterY, far);
    ctx.fillStyle = mid;
    ctx.beginPath();
    ctx.moveTo(0, waterY + 32);
    for (let x = 0; x <= GAME_W; x += 32) ctx.lineTo(x, waterY + 30 + Math.sin(x * 0.018 + t * 0.7) * 7);
    ctx.lineTo(GAME_W, VIEW_BOTTOM); ctx.lineTo(0, VIEW_BOTTOM); ctx.closePath(); ctx.fill();
    ctx.fillStyle = near;
    ctx.beginPath();
    ctx.moveTo(0, waterY + 76);
    for (let x = 0; x <= GAME_W; x += 26) ctx.lineTo(x, waterY + 72 + Math.sin(x * 0.022 + t * 1.1 + 1.4) * 8);
    ctx.lineTo(GAME_W, VIEW_BOTTOM); ctx.lineTo(0, VIEW_BOTTOM); ctx.closePath(); ctx.fill();

    /* 멀리 기울어진 돛과 부서진 선체 */
    const wreckXs = map.id === 'shipwreck' ? [205, 820, 1390] : [250, 1080, 1930];
    for (let i = 0; i < wreckXs.length; i++) {
      const x = ((wreckXs[i] - cam.x * (0.12 + i * 0.06)) % (map.width + 800) + map.width + 800) % (map.width + 800) - 160;
      if (x < -180 || x > GAME_W + 180) continue;
      const y = 230 + i * 13;
      ctx.save(); ctx.globalAlpha = night ? 0.46 : 0.58;
      pxRect(ctx, x - 55, y + 30, 120, 12, '#23343a');
      ctx.fillStyle = '#293c44';
      ctx.beginPath(); ctx.moveTo(x - 48, y + 28); ctx.lineTo(x - 32, y + 43); ctx.lineTo(x + 56, y + 40); ctx.lineTo(x + 66, y + 28); ctx.closePath(); ctx.fill();
      pxRect(ctx, x + 5, y - 72, 4, 103, '#263841');
      ctx.fillStyle = '#34464c'; ctx.beginPath();
      ctx.moveTo(x + 10, y - 68); ctx.lineTo(x + 47, y - 48); ctx.lineTo(x + 10, y - 28); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#283a42'; ctx.beginPath();
      ctx.moveTo(x + 1, y - 54); ctx.lineTo(x - 35, y - 37); ctx.lineTo(x + 1, y - 18); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    /* 지평선 안개 띠 */
    const mist = ctx.createLinearGradient(0, 198, 0, 370);
    mist.addColorStop(0, 'rgba(220,238,234,0.02)');
    mist.addColorStop(0.48, night ? 'rgba(190,218,224,0.22)' : 'rgba(228,241,231,0.46)');
    mist.addColorStop(1, 'rgba(210,232,228,0)');
    ctx.fillStyle = mist; ctx.fillRect(0, 185, GAME_W, 190);

    /* 바람에 밀리는 얇은 파도선 */
    ctx.save();
    ctx.strokeStyle = night ? 'rgba(184,220,230,0.24)' : 'rgba(235,249,239,0.36)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      const y = waterY + 24 + i * 22;
      const drift = (t * (18 + i * 2) + i * 73) % (GAME_W + 80) - 40;
      ctx.beginPath();
      for (let j = 0; j < 3; j++) {
        const x = drift + j * 54;
        ctx.moveTo(x, y + Math.sin(t * 1.7 + j + i) * 2);
        ctx.quadraticCurveTo(x + 18, y - 4, x + 38, y + 1);
      }
      ctx.stroke();
    }
    ctx.restore();

    if (night) {
      const vg = ctx.createRadialGradient(GAME_W / 2, 230, 120, GAME_W / 2, 230, 620);
      vg.addColorStop(0, 'rgba(8,14,25,0)'); vg.addColorStop(1, 'rgba(4,8,16,0.48)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, GAME_W, VIEW_BOTTOM);
    }
  },

  /* 원화 배경 — 화면을 덮게 그리고 살짝 부드러운 톤·비네트를 더한다 */
  drawArtBackground(ctx, map, cam, t, img, sc, night) {
    const iw = img.naturalWidth || img.width || 16;
    const ih = img.naturalHeight || img.height || 9;
    const pan = (map.width > GAME_W) ? clamp(cam.x / (map.width - GAME_W), 0, 1) : 0;
    const dw = GAME_W + 96;
    const dh = dw * (ih / iw);
    const dx = -48 - pan * 96;
    const dy = VIEW_BOTTOM - dh + 6;

    const prevSmooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.imageSmoothingEnabled = prevSmooth;

    ctx.save();
    /* 1) 살짝 바랜 따뜻한 톤 — 전경 캐릭터가 또렷하게 */
    ctx.fillStyle = night ? 'rgba(46,52,104,0.10)' : 'rgba(255,240,214,0.13)';
    ctx.fillRect(0, 0, GAME_W, VIEW_BOTTOM);

    /* 2) 지면 쪽 명도 낮추기 (캐릭터·몬스터 대비) */
    const low = ctx.createLinearGradient(0, VIEW_BOTTOM - 205, 0, VIEW_BOTTOM);
    low.addColorStop(0, 'rgba(18,20,26,0)');
    low.addColorStop(1, night ? 'rgba(8,10,24,0.46)' : 'rgba(30,22,12,0.30)');
    ctx.fillStyle = low;
    ctx.fillRect(0, VIEW_BOTTOM - 205, GAME_W, 205);

    /* 3) 지평선 안개 — 원화와 게임 지형을 잇는 부드러운 띠 */
    const mist = ctx.createLinearGradient(0, VIEW_BOTTOM - 190, 0, VIEW_BOTTOM - 30);
    mist.addColorStop(0, night ? 'rgba(150,180,255,0.05)' : 'rgba(255,252,240,0.10)');
    mist.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, VIEW_BOTTOM - 190, GAME_W, 160);

    /* 4) 가장자리 비네트 */
    const vg = ctx.createRadialGradient(GAME_W / 2, VIEW_BOTTOM * 0.54, 220, GAME_W / 2, VIEW_BOTTOM * 0.54, 640);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, night ? 'rgba(4,6,20,0.46)' : 'rgba(32,18,6,0.22)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, GAME_W, VIEW_BOTTOM);

    /* 별이 잠든 제단은 한 겹 더 어둡고 신비롭게 */
    if (map.id === 'star_boss') {
      ctx.fillStyle = 'rgba(14,8,34,0.28)';
      ctx.fillRect(0, 0, GAME_W, VIEW_BOTTOM);
    }
    ctx.restore();

    this.drawAmbient(ctx, map, cam, t, sc, night);
  },

  drawSunMoon(ctx, map, t, night) {
    const sx = night ? 262 : 632;
    const sy = night ? 96 : 100;
    ctx.save();
    if (night) {
      const g = ctx.createRadialGradient(sx, sy, 8, sx, sy, 150);
      g.addColorStop(0, 'rgba(205,240,255,0.48)');
      g.addColorStop(0.42, 'rgba(140,215,255,0.13)');
      g.addColorStop(1, 'rgba(120,200,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(sx - 160, sy - 160, 320, 320);
      pixelCircle(ctx, sx, sy, 31, '#cfe7f6');
      pixelCircle(ctx, sx, sy, 27, '#e8f6ff');
      pixelCircle(ctx, sx - 3, sy - 3, 23, '#f8fdff');
      ctx.globalAlpha = 0.16;
      pixelCircle(ctx, sx + 9, sy - 3, 6, '#9fc3d8');
      pixelCircle(ctx, sx - 8, sy + 9, 4, '#9fc3d8');
      pixelCircle(ctx, sx + 2, sy + 13, 3, '#9fc3d8');
      ctx.globalAlpha = 1;
      // 달 주변 옅은 고리
      ctx.globalAlpha = 0.18 + 0.08 * Math.sin(t * 0.8);
      ctx.strokeStyle = '#cfeeff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, 44, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = 0.5;
      const g = ctx.createRadialGradient(sx, sy, 6, sx, sy, 145);
      g.addColorStop(0, 'rgba(255,250,214,0.9)');
      g.addColorStop(0.34, 'rgba(255,244,188,0.26)');
      g.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = g;
      ctx.fillRect(sx - 152, sy - 152, 304, 304);
      ctx.globalAlpha = 0.09;
      ctx.fillStyle = '#fff6c8';
      for (let i = 0; i < 6; i++) {
        const a = -1.15 + i * 0.36 + Math.sin(t * 0.22 + i) * 0.035;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(a) * 430, sy + Math.sin(a) * 430);
        ctx.lineTo(sx + Math.cos(a + 0.055) * 430, sy + Math.sin(a + 0.055) * 430);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      pixelCircle(ctx, sx, sy, 33, '#fff2a8');
      pixelCircle(ctx, sx, sy, 27, '#fff8cf');
      pixelCircle(ctx, sx - 2, sy - 2, 20, '#fffdf0');
    }
    ctx.restore();
  },

  cloud(ctx, x, y, s, cols) {
    const c0 = cols[0], c1 = cols[1], c2 = cols[2];
    ctx.save();
    ctx.globalAlpha = 0.94;
    // 밑면 그림자
    pxRect(ctx, x + 10 * s, y + 22 * s, 58 * s, 8 * s, c2);
    // 퍼프
    pixelCircle(ctx, x + 18 * s, y + 16 * s, 11 * s, c1);
    pixelCircle(ctx, x + 38 * s, y + 10 * s, 16 * s, c0);
    pixelCircle(ctx, x + 56 * s, y + 16 * s, 10 * s, c1);
    pxRect(ctx, x + 12 * s, y + 14 * s, 46 * s, 12 * s, c0);
    // 상단 하이라이트
    ctx.globalAlpha = 0.55;
    pixelCircle(ctx, x + 36 * s, y + 5 * s, 9 * s, '#ffffff');
    ctx.restore();
  },

  ridge(ctx, x, baseY, w, h, color, light) {
    // 부드러운 곡선 산맥 (낮은 대비 + 원경 안개)
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, baseY);
    ctx.bezierCurveTo(x - w * 0.34, baseY - h * 0.30, x - w * 0.2, baseY - h * 0.86, x - w * 0.02, baseY - h);
    ctx.bezierCurveTo(x + w * 0.14, baseY - h * 0.92, x + w * 0.32, baseY - h * 0.34, x + w * 0.5, baseY);
    ctx.closePath();
    ctx.fill();
    // 왼쪽 사면 빛
    ctx.save();
    ctx.globalAlpha = 0.20;
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, baseY);
    ctx.bezierCurveTo(x - w * 0.34, baseY - h * 0.30, x - w * 0.2, baseY - h * 0.86, x - w * 0.02, baseY - h);
    ctx.lineTo(x - w * 0.02, baseY);
    ctx.closePath();
    ctx.fill();
    // 산기슭 안개
    ctx.globalAlpha = 0.30;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, baseY - 4, w * 0.52, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },

  hill(ctx, x, baseY, r, h, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - r, baseY);
    ctx.quadraticCurveTo(x, baseY - h * 1.9, x + r, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.globalAlpha = 0.15;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x - r * 0.52, baseY);
    ctx.quadraticCurveTo(x - r * 0.08, baseY - h * 1.62, x + r * 0.3, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  pineSil(ctx, x, baseY, h, color, hi) {
    const w = h * 0.44;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.5, baseY);
    ctx.lineTo(x - w * 0.18, baseY - h * 0.24);
    ctx.lineTo(x - w * 0.42, baseY - h * 0.3);
    ctx.lineTo(x - w * 0.16, baseY - h * 0.58);
    ctx.lineTo(x - w * 0.32, baseY - h * 0.62);
    ctx.lineTo(x, baseY - h);
    ctx.lineTo(x + w * 0.32, baseY - h * 0.62);
    ctx.lineTo(x + w * 0.16, baseY - h * 0.58);
    ctx.lineTo(x + w * 0.42, baseY - h * 0.3);
    ctx.lineTo(x + w * 0.18, baseY - h * 0.24);
    ctx.lineTo(x + w * 0.5, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.moveTo(x, baseY - h);
    ctx.lineTo(x - w * 0.14, baseY - h * 0.6);
    ctx.lineTo(x + w * 0.02, baseY - h * 0.66);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  roundSil(ctx, x, baseY, h, color, hi) {
    const r = h * 0.38;
    ctx.fillStyle = color;
    pxRect(ctx, x - r * 0.14, baseY - h * 0.62, r * 0.28, h * 0.62, color);
    ctx.beginPath();
    ctx.arc(x, baseY - h * 0.72, r, 0, Math.PI * 2);
    ctx.arc(x - r * 0.7, baseY - h * 0.55, r * 0.66, 0, Math.PI * 2);
    ctx.arc(x + r * 0.7, baseY - h * 0.56, r * 0.64, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = hi;
    ctx.beginPath();
    ctx.arc(x - r * 0.24, baseY - h * 0.82, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },

  /* 근경 큰 나무 */
  tree(ctx, x, baseY, s, kind, t2, ph) {
    const tt = t2 || 0;
    const sway = Math.sin(tt * 1.3 + (ph || 0)) * 1.4 * s;
    const trunkH = 52 * s;
    ctx.save();
    ctx.translate(sway * 0.3, 0);
    // 그림자
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#0a1a0a';
    ctx.beginPath();
    ctx.ellipse(x, baseY + 1, 22 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // 기둥
    pxRect(ctx, x - 5 * s, baseY - trunkH, 10 * s, trunkH, '#7b4d27');
    pxRect(ctx, x - 5 * s, baseY - trunkH, 3 * s, trunkH, '#a06a3c');
    pxRect(ctx, x + 3 * s, baseY - trunkH, 2 * s, trunkH, '#5e3a1e');
    // 뿌리
    pxRect(ctx, x - 8 * s, baseY - 5 * s, 4 * s, 5 * s, '#6b421f');
    pxRect(ctx, x + 5 * s, baseY - 4 * s, 4 * s, 4 * s, '#6b421f');

    if (kind === 'maple') {
      const r = 30 * s;
      const bx = x + sway, by = baseY - trunkH;
      // 울퉁불퉁한 잎 덩어리
      const cl = [
        [-0.78, -0.34, 0.68, '#8f2f24'],
        [0.74, -0.3, 0.66, '#a0392a'],
        [0.06, -0.82, 0.84, '#b8452b'],
        [-0.42, -0.98, 0.56, '#cb5734'],
        [0.44, -0.96, 0.52, '#c2502f'],
        [-0.12, -0.46, 0.62, '#c9502f'],
        [0.26, -0.6, 0.5, '#dd6a3c']
      ];
      for (const c of cl) pixelCircle(ctx, bx + c[0] * r, by + c[1] * r, c[2] * r, c[3]);
      // 그늘 (아래)
      ctx.globalAlpha = 0.25;
      pixelCircle(ctx, bx + r * 0.1, by - r * 0.18, r * 0.6, '#6d2118');
      ctx.globalAlpha = 1;
      // 빛 받는 잎
      pixelCircle(ctx, bx - r * 0.42, by - r * 1.12, r * 0.26, '#f0915a');
      pixelCircle(ctx, bx + r * 0.18, by - r * 0.98, r * 0.2, '#e8794a');
      // 흘러내리는 단풍잎
      for (let i = 0; i < 3; i++) {
        const a = (tt * 0.32 + i * 0.37 + (ph || 0)) % 1;
        ctx.globalAlpha = (1 - a) * 0.85;
        this.leaf(ctx, bx - r * 0.9 + a * 14 + Math.sin(a * 7) * 8, by - r * 0.4 + a * 34, 4.4 * s, a * 6, i % 2 ? '#e8794a' : '#c8422c');
        ctx.globalAlpha = 1;
      }
    } else {
      const r = 30 * s;
      const bx = x + sway, by = baseY - trunkH;
      const cl = [
        [-0.76, -0.32, 0.66, '#276b36'],
        [0.72, -0.3, 0.64, '#2d7539'],
        [0.04, -0.8, 0.84, '#368a42'],
        [-0.44, -0.92, 0.54, '#45994c'],
        [0.44, -0.9, 0.5, '#3d8f47'],
        [-0.1, -0.44, 0.6, '#3f9a4a'],
        [0.24, -0.58, 0.46, '#4ba354']
      ];
      for (const c of cl) pixelCircle(ctx, bx + c[0] * r, by + c[1] * r, c[2] * r, c[3]);
      // 그늘 + 하이라이트
      ctx.globalAlpha = 0.22;
      pixelCircle(ctx, bx + r * 0.12, by - r * 0.2, r * 0.62, '#174a22');
      ctx.globalAlpha = 1;
      pixelCircle(ctx, bx - r * 0.4, by - r * 1.04, r * 0.26, '#79c877');
      pixelCircle(ctx, bx + r * 0.2, by - r * 0.9, r * 0.18, '#8ed488');
    }
    ctx.restore();
  },

  bush(ctx, x, baseY, s, t2, ph) {
    const sway = Math.sin((t2 || 0) * 1.6 + (ph || 0)) * 0.8;
    pixelCircle(ctx, x - 12 * s + sway, baseY - 8 * s, 10 * s, '#3f8c47');
    pixelCircle(ctx, x + 12 * s + sway, baseY - 8 * s, 10 * s, '#357d3e');
    pixelCircle(ctx, x + sway, baseY - 13 * s, 12 * s, '#55a757');
    pixelCircle(ctx, x - 4 * s + sway, baseY - 17 * s, 5 * s, '#7ec474');
    pixelCircle(ctx, x + 7 * s + sway, baseY - 15 * s, 3 * s, '#95d888');
  },

  /* 단풍잎 한 장 */
  leaf(ctx, x, y, size, rot, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const s = size;
    pxRect(ctx, -s * 0.5, -s * 0.5, s, s, color);
    pxRect(ctx, -s * 0.2, -s * 1.1, s * 0.4, s * 0.7, color);
    pxRect(ctx, -s * 1.1, -s * 0.2, s * 0.7, s * 0.4, color);
    pxRect(ctx, s * 0.4, -s * 0.2, s * 0.7, s * 0.4, color);
    pxRect(ctx, -s * 0.9, s * 0.3, s * 0.5, s * 0.4, color);
    pxRect(ctx, s * 0.4, s * 0.3, s * 0.5, s * 0.4, color);
    pxRect(ctx, -s * 0.12, s * 0.5, s * 0.24, s * 0.7, '#7a4a22');
    ctx.restore();
  },

  drawAmbient(ctx, map, cam, t, sc, night) {
    const mode = map.ambient || 'leaves';
    if (mode === 'leaves') {
      for (const l of sc.leaves) {
        const x = l.x - cam.x * 0.82 + Math.sin(t * 0.7 + l.ph) * l.sway;
        let y = (l.y + t * l.sp) % 470;
        if (x < -14 || x > GAME_W + 14) continue;
        ctx.globalAlpha = 0.55 + 0.35 * Math.abs(Math.sin(t * 1.1 + l.ph));
        this.leaf(ctx, x, y, l.s * 2.4, t * l.spin + l.ph, l.tone > 0.6 ? '#e4602f' : l.tone > 0.3 ? '#f0944a' : '#c8452c');
      }
      ctx.globalAlpha = 1;
    } else {
      // 포자 / 잔향 (아래 → 위)
      const echo = !!map.echo;
      for (const l of sc.leaves) {
        const x = l.x - cam.x * 0.82 + Math.sin(t * 0.55 + l.ph) * l.sway;
        const y = 468 - ((l.y * 0.9 + t * l.sp * 0.7) % 430);
        if (x < -10 || x > GAME_W + 10) continue;
        ctx.globalAlpha = 0.22 + 0.4 * Math.abs(Math.sin(t * 1.6 + l.ph));
        pxRect(ctx, x, y, 2.4, 2.4, echo ? (l.tone > 0.5 ? '#bff4ff' : '#8fe8ff') : (l.tone > 0.5 ? '#bfffc8' : '#7fe6a8'));
      }
      ctx.globalAlpha = 1;
    }

    // 반딧불이 (밤)
    if (night) {
      for (const f of sc.fireflies) {
        const x = f.x - cam.x * 0.85 + Math.sin(t * f.sp + f.ph) * 22;
        const y = f.y + Math.sin(t * f.sp * 1.7 + f.ph * 2) * 16;
        if (x < -20 || x > GAME_W + 20) continue;
        const pulse = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.7 + f.ph));
        ctx.globalAlpha = pulse * 0.10;
        ctx.fillStyle = '#8ef0c0';
        ctx.beginPath();
        ctx.arc(x, y, 11 * f.s, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = pulse * 0.22;
        ctx.fillStyle = '#c8ffe0';
        ctx.beginPath();
        ctx.arc(x, y, 6 * f.s, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = pulse * 0.95;
        pxRect(ctx, x - 1.4, y - 1.4, 2.8, 2.8, '#f4fff0');
        if (pulse > 0.82) {
          ctx.globalAlpha = (pulse - 0.82) * 3;
          pxRect(ctx, x - 5, y - 0.7, 10, 1.4, '#eafff4');
          pxRect(ctx, x - 0.7, y - 5, 1.4, 10, '#eafff4');
        }
      }
      ctx.globalAlpha = 1;
    }
  },

  /* 캐릭터 앞쪽 근경 레이어 */
  drawForeground(ctx, map, cam, t) {
    if (map.interior) return;
    this.drawForegroundBase(ctx, map, cam, t);
  },

  drawForegroundBase(ctx, map, cam, t) {
    const sc = this.ensureScenery(map);
    const night = !!map.night;
    const fis = map.fishing;
    // 발밑 앞 잔디
    const gy = map.groundY;
    if (map.coastArt) {
      this.drawCoastForeground(ctx, map, cam, t, gy);
      return;
    }
    for (let i = 0; i < sc.grassFringe.length; i++) {
      const g = sc.grassFringe[i];
      if (fis && g.x > fis.waterX - 24 && g.x < fis.waterX + fis.waterW + 24) continue;
      const x = g.x - cam.x;
      if (x < -10 || x > GAME_W + 10) continue;
      const sway = Math.sin(t * 1.8 + g.ph) * 1.6;
      const h = g.h;
      ctx.fillStyle = g.tone > 0.5 ? (map.grassHi || '#7fd67c') : (map.grass || '#4fa858');
      ctx.fillRect(Math.round(x), gy - 2 - h, 2, h);
      ctx.fillRect(Math.round(x + sway), gy - 5 - h, 2, h - 1);
    }
    // 밤 숲 발광 버섯
    if (night) {
      for (const m of sc.glowMush) {
        const x = m.x - cam.x;
        if (x < -30 || x > GAME_W + 30) continue;
        const pulse = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.2 + m.ph));
        ctx.globalAlpha = pulse * 0.16;
        pxRect(ctx, x - 22 * m.s, gy - 34 * m.s, 44 * m.s, 34 * m.s, m.c);
        ctx.globalAlpha = pulse * 0.55;
        ctx.fillStyle = m.c;
        ctx.beginPath();
        ctx.ellipse(x, gy - 14 * m.s, 9 * m.s, 6 * m.s, 0, Math.PI, 0);
        ctx.fill();
        ctx.globalAlpha = 1;
        pxRect(ctx, x - 1.5, gy - 12 * m.s, 3, 12 * m.s, '#d8e8e0');
        pxRect(ctx, x - 0.5, gy - 15 * m.s, 1, 2, '#ffffff');
      }
      ctx.globalAlpha = 1;
    }
    // 앞쪽으로 흐르는 낙엽 (살짝 빠르게)
    if (map.ambient === 'leaves') {
      for (let i = 0; i < sc.leaves.length; i += 4) {
        const l = sc.leaves[i];
        const x = l.x - cam.x * 1.16 + Math.sin(t * 0.9 + l.ph) * l.sway * 1.3;
        const y = (l.y * 0.6 + 90 + t * l.sp * 1.4) % 460;
        if (x < -16 || x > GAME_W + 16) continue;
        ctx.globalAlpha = 0.38;
        this.leaf(ctx, x, y, l.s * 2.6, t * l.spin * 1.3 + l.ph, '#a83d24');
      }
      ctx.globalAlpha = 1;
    }
  },

  drawCoastForeground(ctx, map, cam, t, gy) {
    ctx.save();
    for (let i = 0; i < 12; i++) {
      const x = ((i * 97 + t * (22 + i % 4 * 7) - cam.x * 1.05) % (GAME_W + 50) + GAME_W + 50) % (GAME_W + 50) - 25;
      const y = gy - 4 - (i % 3) * 5;
      ctx.globalAlpha = 0.16 + 0.1 * Math.sin(t * 2 + i);
      ctx.fillStyle = i % 2 ? '#d8f0e8' : '#c4e4e8';
      ctx.beginPath(); ctx.ellipse(x, y, 4 + i % 3, 2 + (i % 2), -0.2, 0, Math.PI * 2); ctx.fill();
      if (i % 3 === 0) pxRect(ctx, x + 5, y - 8 - Math.sin(t * 4 + i) * 3, 2, 4, 'rgba(215,242,241,0.48)');
    }
    ctx.restore();
  },

  /* ============================================================
     지형
     ============================================================ */
  /* ============================================================
     v39 — 타일/소품 스프라이트 그리기
     ============================================================ */
  drawTiledGround(ctx, map, cam, t) {
    const img = TileArt.ground(map);
    if (!img) return false;
    const gy = map.groundY;
    const w = img.width;
    const top = Math.round(gy - TILE_GROUND_ANCHOR);
    let off = -(cam.x % w);
    if (off > 0) off -= w;
    for (let x = off; x < GAME_W; x += w) {
      ctx.drawImage(img, Math.round(x), top);
    }
    /* 집 안 — 창가 빛줄기 */
    if (map.interior) {
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = '#ffe9b0';
      for (let i = 0; i < 4; i++) {
        const x = (620 + i * 52 - cam.x * 0.98) % (GAME_W + 120) - 60;
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.lineTo(x + 46, gy);
        ctx.lineTo(x + 92, VIEW_BOTTOM);
        ctx.lineTo(x + 46, VIEW_BOTTOM);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    return true;
  },

  drawTiledPlatforms(ctx, map, cam, t) {
    const img = TileArt.plat(map);
    if (!img) return false;
    const tt = t || 0;
    const cap = TILE_PLAT.cap, mid = TILE_PLAT.mid;
    const grass = map.grassHi || '#7cd472';
    const grassD = map.grassDark || '#3d8f42';
    for (const pf of map.platforms) {
      if (pf.ground) continue;
      const sx = pf.x - cam.x;
      if (sx > GAME_W + 40 || sx + pf.w < -40) continue;
      ctx.save();
      ctx.globalAlpha = 0.16;
      pxRect(ctx, sx + 8, pf.y + 5, pf.w - 16, 8, '#000');
      ctx.restore();
      const y = Math.round(pf.y - TILE_PLAT.anchor);
      const left = Math.round(sx);
      ctx.drawImage(img, 0, 0, cap, img.height, left, y, cap, img.height);
      const innerX = left + cap;
      const innerW = pf.w - cap * 2;
      if (innerW > 0) {
        const pat = TileArt.platPattern(ctx, img, TileArt.styleOf(map));
        if (pat) {
          ctx.save();
          ctx.translate(innerX, y);
          ctx.fillStyle = pat;
          ctx.fillRect(0, 0, innerW, img.height);
          ctx.restore();
        } else {
          for (let mx = 0; mx < innerW; mx += mid) {
            const seg = Math.min(mid, innerW - mx);
            ctx.drawImage(img, cap, 0, seg, img.height, innerX + mx, y, seg, img.height);
          }
        }
      }
      ctx.drawImage(img, cap + mid, 0, cap, img.height,
        Math.round(sx + pf.w - cap), y, cap, img.height);
      /* 바람에 흔들리는 풀잎 — 정지된 타일 위에 생기를 */
      for (let i = 16; i < pf.w - 16; i += 52) {
        const gx = sx + i + ((i * 7) % 11);
        const sway = Math.sin(tt * 1.7 + (pf.x + i) * 0.03) * 1.4;
        pxRect(ctx, gx, pf.y - 3, 2, 4, grassD);
        pxRect(ctx, gx + sway, pf.y - 7, 2, 5, grass);
        pxRect(ctx, gx + 2, pf.y - 4, 2, 4, grassD);
      }
    }
    return true;
  },

  drawTiledLadder(ctx, l, cam, t, map) {
    const img = TileArt.ladder(map || {});
    if (!img) return false;
    const kind = TILE_ROPE_SETS[TileArt.styleOf(map || {})] ? 'rope' : 'wood';
    const conf = TILE_LADDER[kind];
    const x = Math.round(l.x - conf.w / 2);
    const y0 = Math.round(l.top), y1 = Math.round(l.bottom);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 2, y0 - 6, conf.w + 4, y1 - y0 + 8);
    ctx.clip();
    for (let y = y0; y < y1; y += conf.step) {
      ctx.drawImage(img, x, Math.round(y));
    }
    ctx.restore();
    /* 위쪽 고정 — 발판 밑으로 살짝만 */
    pxRect(ctx, x - 2, y0 - 2, conf.w + 4, 3, 'rgba(60,40,22,0.55)');
    return true;
  },

  drawGround(ctx, map, cam, t) {
    if (this.drawTiledGround(ctx, map, cam, t)) return;
    const gy = map.groundY;
    const sc = this.ensureScenery(map);
    const night = !!map.night;

    /* 3번 — 오두막 안: 널판 마루 */
    if (map.interior) {
      this.drawHomeFloor(ctx, map, cam, t, gy);
      return;
    }

    if (map.coastArt) {
      this.drawCoastGround(ctx, map, cam, t, gy, night);
      return;
    }

    let soil = sc.soilGrad;
    if (!soil || sc.soilCtx !== ctx) {
      soil = ctx.createLinearGradient(0, gy, 0, VIEW_BOTTOM + 24);
      soil.addColorStop(0, map.soilTop || '#8a5a35');
      soil.addColorStop(0.45, map.soilMid || map.soilTop || '#7a4d2c');
      soil.addColorStop(1, map.soilBottom || '#5b3a21');
      sc.soilGrad = soil; sc.soilCtx = ctx;
    }
    ctx.fillStyle = soil;
    ctx.fillRect(0, gy, GAME_W, VIEW_BOTTOM - gy + 24);

    // 흙 결 / 자갈
    for (let i = 0; i < 30; i++) {
      const bx = ((i * 173) - cam.x * 0.98) % (GAME_W + 90) - 45;
      const by = gy + 14 + (i % 5) * 9;
      pxRect(ctx, bx, by, 18 + (i % 4) * 9, 3, 'rgba(0,0,0,0.10)');
      pxRect(ctx, bx + 3, by - 2, 9, 2, 'rgba(255,255,255,0.05)');
    }
    for (const p of sc.pebbles) {
      const x = p.x - cam.x;
      if (x < -12 || x > GAME_W + 12) continue;
      pxRect(ctx, x, gy + 16 + p.s * 3, 4 * p.s, 3 * p.s, 'rgba(0,0,0,0.18)');
      pxRect(ctx, x, gy + 15 + p.s * 3, 3 * p.s, 2 * p.s, 'rgba(255,255,255,0.10)');
    }

    // 잔디 띠
    pxRect(ctx, 0, gy - 9, GAME_W, 15, map.grass || '#57b95a');
    pxRect(ctx, 0, gy - 9, GAME_W, 4, map.grassHi || '#7cd472');
    pxRect(ctx, 0, gy + 2, GAME_W, 4, map.grassDark || '#3d8f42');
    // 잔디 윗단 실루엣 (들쭉날쭉)
    for (let i = 0; i < 120; i++) {
      const gx = ((i * 9) - cam.x) % (GAME_W + 20) - 10;
      const hh = 2 + ((i * 7) % 4);
      pxRect(ctx, gx, gy - 9 - hh, 7, hh, map.grass || '#57b95a');
    }
    // 잔디 결
    for (let i = 0; i < 40; i++) {
      const gx = ((i * 97) - cam.x) % (GAME_W + 40) - 20;
      pxRect(ctx, gx, gy - 8 + (i % 3) * 4, 8, 1.6, 'rgba(255,255,255,0.10)');
    }

    // 잔디 포기 (바람에 흔들림)
    for (const g of sc.tufts) {
      const x = g.x - cam.x;
      if (x < -12 || x > GAME_W + 12) continue;
      const sway = Math.sin(t * 1.5 + g.ph) * 1.4;
      const h = g.h;
      for (let b = 0; b < g.n; b++) {
        const bx = x + b * 3;
        const bh = h - b * 1.2;
        ctx.fillStyle = b === 0 ? (g.tone > 0.55 ? '#8fe08a' : '#6ccb68') : (g.tone > 0.5 ? '#5fb85e' : '#4fa457');
        ctx.fillRect(Math.round(bx), gy - 9 - bh, 2, bh);
        ctx.fillRect(Math.round(bx + sway * (0.6 + b * 0.2)), gy - 11 - bh, 2, 3);
      }
    }

    // 꽃
    for (const f of sc.flowers) {
      const x = f.x - cam.x;
      if (x < -8 || x > GAME_W + 8) continue;
      const sway = Math.sin(t * 1.3 + f.ph) * 1.2;
      pxRect(ctx, x, gy - 9 - f.h, 2, f.h, '#3f8f45');
      const fx = x + sway * 0.5, fy = gy - 10 - f.h;
      pxRect(ctx, fx - 3, fy - 3, 7, 4, f.c);
      pxRect(ctx, fx - 1, fy - 5, 3, 8, f.c);
      pxRect(ctx, fx, fy - 1, 2, 2, '#fff3c4');
      if (f.n > 4) pxRect(ctx, fx - 1, fy - 7, 2, 2, f.c);
    }
  },

  drawCoastGround(ctx, map, cam, t, gy, night) {
    const ship = map.id === 'shipwreck';
    ctx.fillStyle = ship ? '#493527' : '#746b5a';
    ctx.fillRect(0, gy, GAME_W, VIEW_BOTTOM - gy + 28);
    if (ship) {
      pxRect(ctx, 0, gy - 8, GAME_W, 18, '#76543a');
      pxRect(ctx, 0, gy - 8, GAME_W, 4, '#aa8054');
      for (let i = 0; i < 16; i++) {
        const x = ((i * 79 - cam.x * 0.96) % (GAME_W + 80) + GAME_W + 80) % (GAME_W + 80) - 40;
        pxRect(ctx, x, gy + 10, 3, 72, '#33251d');
        pxRect(ctx, x + 4, gy + 13 + i % 3 * 13, 16, 2, 'rgba(224,187,139,0.16)');
      }
      pxRect(ctx, 0, gy + 74, GAME_W, 8, '#241d1a');
    } else {
      pxRect(ctx, 0, gy - 9, GAME_W, 18, '#887b63');
      pxRect(ctx, 0, gy - 9, GAME_W, 3, '#b5aa8d');
      pxRect(ctx, 0, gy - 3, GAME_W, 4, night ? '#5d7778' : '#a4b5a5');
      for (let i = 0; i < 34; i++) {
        const x = ((i * 59 - cam.x * 0.92) % (GAME_W + 40) + GAME_W + 40) % (GAME_W + 40) - 20;
        const y = gy + 12 + (i % 6) * 11;
        pxRect(ctx, x, y, 5 + i % 4, 2, i % 2 ? 'rgba(238,225,193,0.2)' : 'rgba(30,44,48,0.18)');
      }
    }
  },

  /* ============================================================
     3번 — 유준의 오두막 안 / 마당 텃밭
     ============================================================ */
  drawHomeRoomBackground(ctx, map, cam, t) {
    const gy = map.groundY;
    /* 벽지 */
    const wall = ctx.createLinearGradient(0, 0, 0, gy);
    wall.addColorStop(0, '#5e3d29');
    wall.addColorStop(0.45, '#7d5640');
    wall.addColorStop(1, '#93684a');
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, GAME_W, gy);
    /* 벽지 세로 줄무늬 */
    for (let i = 0; i < 40; i++) {
      const x = ((i * 48 - cam.x * 0.98) % (GAME_W + 60) + GAME_W + 60) % (GAME_W + 60) - 30;
      pxRect(ctx, x, 60, 14, gy - 60, 'rgba(255,226,180,0.035)');
    }
    /* 천장 들보 */
    pxRect(ctx, 0, 0, GAME_W, 54, '#3a2416');
    pxRect(ctx, 0, 50, GAME_W, 6, '#5a3a22');
    for (let i = 0; i < 12; i++) {
      const x = ((i * 130 - cam.x * 0.9) % (GAME_W + 160) + GAME_W + 160) % (GAME_W + 160) - 80;
      pxRect(ctx, x, 0, 16, 50, 'rgba(20,12,6,0.35)');
    }
    /* 벽지 무늬 — 작은 단풍 다이아 */
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 24; col++) {
        const bx = ((col * 72 + (row % 2) * 36 - cam.x * 0.98) % (GAME_W + 120) + GAME_W + 120) % (GAME_W + 120) - 60;
        const by = 76 + row * 42;
        if (by > gy - 40) continue;
        ctx.globalAlpha = 0.07;
        pxRect(ctx, bx - 3, by, 7, 2, '#ffe9c0');
        pxRect(ctx, bx - 1, by - 2, 3, 6, '#ffe9c0');
        pxRect(ctx, bx, by - 4, 1, 2, '#ffe9c0');
        ctx.globalAlpha = 1;
      }
    }
    /* 천장 몰딩 · 허리선 */
    pxRect(ctx, 0, 56, GAME_W, 4, 'rgba(255,226,180,0.12)');
    pxRect(ctx, 0, gy - 40, GAME_W, 2, 'rgba(30,18,8,0.18)');
    /* 걸레받이 */
    pxRect(ctx, 0, gy - 26, GAME_W, 26, '#5a3a22');
    pxRect(ctx, 0, gy - 26, GAME_W, 4, '#7d5433');
    pxRect(ctx, 0, gy - 22, GAME_W, 2, 'rgba(255,226,180,0.10)');

    /* 창문 — 바깥의 가을 풍경 + 빛줄기 */
    const win = (map.homeRoom && map.homeRoom.window) || { x: 660, y: 300 };
    const wx = win.x - cam.x;
    const wy = win.y;
    if (wx > -160 && wx < GAME_W + 160) {
      pxRect(ctx, wx - 78, wy - 62, 156, 128, '#3a2416');
      const sky = ctx.createLinearGradient(0, wy - 50, 0, wy + 56);
      sky.addColorStop(0, '#ffd9a0');
      sky.addColorStop(1, '#ffeec8');
      ctx.fillStyle = sky;
      ctx.fillRect(wx - 68, wy - 52, 136, 108);
      const hills = ctx.createLinearGradient(0, wy + 10, 0, wy + 56);
      hills.addColorStop(0, 'rgba(198,224,170,0)');
      hills.addColorStop(1, '#9cc47f');
      ctx.fillStyle = hills;
      ctx.fillRect(wx - 68, wy + 12, 136, 44);
      for (let i = 0; i < 4; i++) {
        const tx = wx - 52 + i * 34;
        this.tree(ctx, tx, wy + 40, 0.52 + (i % 2) * 0.16, i % 2 ? 'maple' : 'green', t, i * 1.7);
      }
      /* 커튼 — 붉은 천 + 커튼봉 */
      for (const cw of [-1, 1]) {
        const cx0 = wx + cw * 74 - (cw > 0 ? 0 : 30);
        pxRect(ctx, cx0, wy - 70, 30, 138, '#6b2f28');
        pxRect(ctx, cx0 + 3, wy - 68, 24, 132, '#a8463a');
        pxRect(ctx, cx0 + 6, wy - 68, 4, 130, '#c9604e');
        pxRect(ctx, cx0 + 18, wy - 68, 3, 130, '#8a382f');
        pxRect(ctx, cx0 + 1, wy + 6, 28, 6, '#e0b877');
      }
      pxRect(ctx, wx - 112, wy - 74, 224, 6, '#4a3020');
      pxRect(ctx, wx - 112, wy - 74, 224, 2, '#8a6238');
      /* 창살 */
      pxRect(ctx, wx - 2, wy - 52, 4, 108, '#4a3020');
      pxRect(ctx, wx - 68, wy - 2, 136, 4, '#4a3020');
      /* 빛줄기 */
      ctx.save();
      ctx.globalAlpha = 0.10 + 0.02 * Math.sin(t * 0.8);
      ctx.fillStyle = '#fff0c8';
      ctx.beginPath();
      ctx.moveTo(wx - 60, wy + 56);
      ctx.lineTo(wx + 60, wy + 56);
      ctx.lineTo(wx + 150, gy);
      ctx.lineTo(wx - 150, gy);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    /* 문 (마당으로) */
    const dx = 96 - cam.x;
    if (dx > -140 && dx < GAME_W + 140) {
      pxRect(ctx, dx - 46, gy - 132, 92, 132, '#3a2416');
      pxRect(ctx, dx - 40, gy - 126, 80, 126, '#6b4423');
      pxRect(ctx, dx - 36, gy - 120, 72, 54, '#7d5433');
      pxRect(ctx, dx - 36, gy - 60, 72, 54, '#7d5433');
      for (let i = 0; i < 3; i++) pxRect(ctx, dx - 34, gy - 116 + i * 17, 68, 2, 'rgba(60,36,18,0.5)');
      for (let i = 0; i < 3; i++) pxRect(ctx, dx - 34, gy - 56 + i * 17, 68, 2, 'rgba(60,36,18,0.5)');
      pxRect(ctx, dx + 24, gy - 70, 6, 6, '#ffd76a');
      pxRect(ctx, dx - 52, gy - 6, 104, 6, '#8a5a35');
    }
  },

  drawHomeFloor(ctx, map, cam, t, gy) {
    const floor = ctx.createLinearGradient(0, gy, 0, VIEW_BOTTOM + 24);
    floor.addColorStop(0, '#a8743e');
    floor.addColorStop(1, '#6b4423');
    ctx.fillStyle = floor;
    ctx.fillRect(0, gy, GAME_W, VIEW_BOTTOM - gy + 26);
    /* 마루 널 */
    for (let i = 0; i < 14; i++) {
      const x = ((i * 76 - cam.x * 0.98) % (GAME_W + 90) + GAME_W + 90) % (GAME_W + 90) - 40;
      pxRect(ctx, x, gy, 2, VIEW_BOTTOM - gy + 26, 'rgba(60,36,18,0.32)');
      pxRect(ctx, x + 3, gy + 8, 1.5, VIEW_BOTTOM - gy + 10, 'rgba(255,226,180,0.06)');
    }
    /* 걸레받이 그늘 */
    pxRect(ctx, 0, gy, GAME_W, 5, 'rgba(30,18,8,0.35)');
    /* 창가 빛 반짝 */
    for (let i = 0; i < 5; i++) {
      const x = (620 + i * 46 - cam.x) % (GAME_W + 100);
      if (x < -20 || x > GAME_W + 20) continue;
      ctx.globalAlpha = 0.10 + 0.05 * Math.sin(t * 1.4 + i);
      pxRect(ctx, x, gy + 10 + (i % 3) * 9, 34, 4, '#ffe6b0');
      ctx.globalAlpha = 1;
    }
  },

  /* 집 안 전경 — 가구·트로피·러그. 플레이어 뒤에 그린다. */
  drawHomeRoom(ctx, map, cam, t, player) {
    const hr = map.homeRoom || {};
    const home = (player && player.home) || {};
    const h = (typeof normalizeHome === 'function') ? normalizeHome(home) : { furn: {}, owned: [] };
    /* 러그 */
    const rug = hr.rug;
    if (rug) {
      const rx = rug.x - cam.x;
      if (rx > -240 && rx < GAME_W + 240) {
        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.fillStyle = '#8f3f34';
        ctx.beginPath();
        ctx.ellipse(rx, rug.y + 4, 150, 20, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#b85545';
        ctx.beginPath();
        ctx.ellipse(rx, rug.y + 4, 128, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#e8c98a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(rx, rug.y + 4, 110, 11, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    /* 슬롯 가구 */
    for (const slot of HOME_SLOTS) {
      const id = h.furn[slot.id];
      const pos = hr.slots && hr.slots[slot.id];
      if (!id || !pos) continue;
      this.drawFurniture(ctx, id, pos.x, pos.y, cam, t);
    }
    /* 트로피 선반 */
    if (hr.shelf) this.drawTrophyShelf(ctx, hr.shelf, cam, t, player);
  },

  drawFurniture(ctx, id, x, baseY, cam, t) {
    const sx = x - cam.x;
    if (sx < -220 || sx > GAME_W + 220) return;
    switch (id) {
      case 'fireplace': {
        /* 돌벽난로 */
        for (let r = 0; r < 9; r++) {
          for (let c = 0; c < 5; c++) {
            const bw = 34, bh = 20;
            pxRect(ctx, sx - 85 + c * bw + (r % 2) * 8, baseY - 170 + r * bh, bw - 4, bh - 3, r % 2 ? '#8a7a6a' : '#9c8c7a');
            pxRect(ctx, sx - 85 + c * bw + (r % 2) * 8, baseY - 170 + r * bh, bw - 4, 3, '#b8a894');
          }
        }
        pxRect(ctx, sx - 70, baseY - 104, 140, 104, '#2a1a12');
        pxRect(ctx, sx - 56, baseY - 90, 112, 90, '#1a100a');
        /* 불 */
        const flick = 0.8 + 0.2 * Math.sin(t * 7 + x);
        ctx.save();
        ctx.globalAlpha = 0.28 * flick;
        const glow = ctx.createRadialGradient(sx, baseY - 34, 8, sx, baseY - 34, 130);
        glow.addColorStop(0, '#ffb45a');
        glow.addColorStop(1, 'rgba(255,140,60,0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(sx, baseY - 34, 130, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        for (let i = 0; i < 3; i++) {
          const fh = 34 + Math.sin(t * 6 + i * 2) * 10;
          ctx.fillStyle = i === 0 ? '#ff8a3a' : i === 1 ? '#ffc45a' : '#ffe9a0';
          ctx.beginPath();
          ctx.moveTo(sx - 22 + i * 12, baseY - 8);
          ctx.quadraticCurveTo(sx - 12 + i * 12, baseY - 20 - fh, sx - 2 + i * 12, baseY - 8);
          ctx.fill();
        }
        /* 장작 */
        pxRect(ctx, sx - 34, baseY - 14, 68, 8, '#5a3a22');
        pxRect(ctx, sx - 24, baseY - 20, 48, 7, '#6b4423');
        /* 선반 위 물건 */
        pxRect(ctx, sx - 96, baseY - 186, 192, 10, '#6b4423');
        pxRect(ctx, sx - 96, baseY - 186, 192, 3, '#8a5a35');
        pxRect(ctx, sx - 74, baseY - 204, 14, 18, '#c9a24a');
        pxRect(ctx, sx - 52, baseY - 200, 10, 14, '#8fb4c8');
        break;
      }
      case 'bookshelf': {
        pxRect(ctx, sx - 90, baseY - 190, 180, 190, '#5a3a22');
        pxRect(ctx, sx - 82, baseY - 182, 164, 182, '#3a2416');
        const cols = ['#c8402c', '#e2b03a', '#4f8a9a', '#6b8f5a', '#c58cff', '#e07a2a'];
        for (let r = 0; r < 4; r++) {
          pxRect(ctx, sx - 82, baseY - 182 + r * 45, 164, 5, '#7d5433');
          for (let b = 0; b < 7; b++) {
            const bh = 26 + ((r * 7 + b) % 3) * 5;
            pxRect(ctx, sx - 76 + b * 21, baseY - 178 + r * 45 + (30 - bh), 15, bh, cols[(r + b) % cols.length]);
            pxRect(ctx, sx - 76 + b * 21, baseY - 178 + r * 45 + (30 - bh), 15, 3, 'rgba(255,255,255,0.25)');
          }
        }
        /* 화분 하나 */
        pxRect(ctx, sx + 48, baseY - 188, 22, 12, '#a4542e');
        pxRect(ctx, sx + 52, baseY - 198, 4, 12, '#5cc063');
        break;
      }
      case 'starlight_lamp': {
        /* 바닥 스탠드 + 천 등갓 */
        pxRect(ctx, sx - 3, baseY - 152, 6, 152, '#8a5a35');
        pxRect(ctx, sx - 3, baseY - 152, 2, 152, '#a8743e');
        pxRect(ctx, sx - 24, baseY - 6, 48, 7, '#8a5a35');
        pxRect(ctx, sx - 24, baseY - 6, 48, 2, '#c99a5e');
        const pulse = 0.75 + 0.25 * Math.sin(t * 2);
        ctx.save();
        ctx.globalAlpha = 0.20 * pulse;
        const lg = ctx.createRadialGradient(sx, baseY - 170, 8, sx, baseY - 170, 110);
        lg.addColorStop(0, '#ffe9a0');
        lg.addColorStop(1, 'rgba(255,230,160,0)');
        ctx.fillStyle = lg;
        ctx.beginPath(); ctx.arc(sx, baseY - 170, 110, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        /* 등갓 */
        ctx.fillStyle = '#f6e3b8';
        ctx.beginPath();
        ctx.moveTo(sx - 10, baseY - 196);
        ctx.lineTo(sx + 10, baseY - 196);
        ctx.lineTo(sx + 22, baseY - 160);
        ctx.lineTo(sx - 22, baseY - 160);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffe9a0';
        ctx.beginPath();
        ctx.moveTo(sx - 8, baseY - 193);
        ctx.lineTo(sx + 8, baseY - 193);
        ctx.lineTo(sx + 18, baseY - 163);
        ctx.lineTo(sx - 18, baseY - 163);
        ctx.closePath(); ctx.fill();
        pxRect(ctx, sx - 12, baseY - 200, 24, 4, '#8a5a35');
        /* 등갓 안의 별 */
        ctx.save();
        ctx.globalAlpha = 0.55 + 0.35 * Math.sin(t * 3);
        ctx.fillStyle = '#fffbe8';
        ctx.beginPath();
        const sy2 = baseY - 176;
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
          const r = i === 0 ? 7 : 3.6;
          if (i === 0) ctx.moveTo(sx + Math.cos(a) * 7, sy2 + Math.sin(a) * 7);
          else ctx.lineTo(sx + Math.cos(a) * r, sy2 + Math.sin(a) * r);
        }
        ctx.closePath(); ctx.fill();
        ctx.restore();
        break;
      }
      case 'maple_frame': {
        pxRect(ctx, sx - 58, baseY - 208, 116, 86, '#8a5a35');
        pxRect(ctx, sx - 52, baseY - 202, 104, 74, '#f2e0b8');
        /* 그림 속 단풍나무 */
        pxRect(ctx, sx - 52, baseY - 156, 104, 28, '#8fbf7a');
        pxRect(ctx, sx - 4, baseY - 172, 8, 30, '#6b4423');
        ctx.fillStyle = '#e85739';
        ctx.beginPath(); ctx.arc(sx - 14, baseY - 178, 18, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(sx + 12, baseY - 182, 15, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(sx, baseY - 196, 16, 0, Math.PI * 2); ctx.fill();
        pxRect(ctx, sx - 58, baseY - 210, 116, 5, '#6b4423');
        break;
      }
      case 'eundong_cushion': {
        /* 둥근 방석 — 테두리 천과 발자국 */
        ctx.fillStyle = '#a86a34';
        ctx.beginPath();
        ctx.ellipse(sx, baseY - 12, 48, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e8b46a';
        ctx.beginPath();
        ctx.ellipse(sx, baseY - 16, 42, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f6d79a';
        ctx.beginPath();
        ctx.ellipse(sx, baseY - 18, 34, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        /* 스티치 */
        ctx.strokeStyle = '#c98a4a';
        ctx.lineWidth = 1.2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.ellipse(sx, baseY - 16, 39, 12.4, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        /* 발자국 */
        ctx.fillStyle = '#a86a34';
        ctx.beginPath(); ctx.arc(sx - 10, baseY - 17, 4.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(sx + 8, baseY - 15, 4.6, 0, Math.PI * 2); ctx.fill();
        for (let i = 0; i < 3; i++) {
          ctx.beginPath(); ctx.arc(sx - 14 + i * 4, baseY - 23, 1.8, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(sx + 4 + i * 4, baseY - 21, 1.8, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }
      case 'low_table': {
        pxRect(ctx, sx - 56, baseY - 44, 112, 10, '#a8743e');
        pxRect(ctx, sx - 56, baseY - 44, 112, 3, '#c99a5e');
        pxRect(ctx, sx - 48, baseY - 34, 8, 34, '#7d5433');
        pxRect(ctx, sx + 40, baseY - 34, 8, 34, '#7d5433');
        /* 찻잔 */
        pxRect(ctx, sx - 12, baseY - 56, 18, 12, '#f2e8d0');
        pxRect(ctx, sx + 6, baseY - 52, 6, 5, '#f2e8d0');
        ctx.globalAlpha = 0.4 + 0.2 * Math.sin(t * 2);
        pxRect(ctx, sx - 5, baseY - 66, 2, 10, '#ffffff');
        ctx.globalAlpha = 1;
        break;
      }
      case 'guitar_stand': {
        /* 스탠드 */
        pxRect(ctx, sx - 18, baseY - 30, 4, 30, '#5a3a22');
        pxRect(ctx, sx + 14, baseY - 30, 4, 30, '#5a3a22');
        pxRect(ctx, sx - 22, baseY - 6, 44, 5, '#5a3a22');
        /* 기타 */
        ctx.save();
        ctx.translate(sx, baseY - 44);
        ctx.rotate(-0.16);
        ctx.fillStyle = '#c98a4a';
        ctx.beginPath(); ctx.ellipse(0, 6, 26, 20, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e0a860';
        ctx.beginPath(); ctx.ellipse(0, 6, 18, 13, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3a2416';
        ctx.beginPath(); ctx.arc(0, 6, 6, 0, Math.PI * 2); ctx.fill();
        pxRect(ctx, -4, -52, 8, 46, '#6b4423');
        pxRect(ctx, -6, -62, 12, 12, '#3a2416');
        for (let i = 0; i < 4; i++) pxRect(ctx, -3 + i * 2, -50, 0.8, 44, '#f2e8d0');
        ctx.restore();
        break;
      }
      case 'maple_pot': {
        pxRect(ctx, sx - 34, baseY - 34, 68, 34, '#a4542e');
        pxRect(ctx, sx - 38, baseY - 38, 76, 8, '#c96a3a');
        pxRect(ctx, sx - 4, baseY - 84, 8, 48, '#6b4423');
        ctx.fillStyle = '#e85739';
        ctx.beginPath(); ctx.arc(sx - 16, baseY - 90, 20, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(sx + 16, baseY - 96, 18, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(sx, baseY - 110, 20, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff8a5a';
        ctx.beginPath(); ctx.arc(sx + 4, baseY - 104, 10, 0, Math.PI * 2); ctx.fill();
        break;
      }
      default: break;
    }
  },

  drawTrophyShelf(ctx, shelf, cam, t, player) {
    const sx = shelf.x - cam.x;
    if (sx < -240 || sx > GAME_W + 240) return;
    const sy = shelf.y;
    const list = (typeof Trophy !== 'undefined') ? Trophy.list(player || {}) : [];
    /* 선반 */
    pxRect(ctx, sx - 150, sy + 42, 300, 10, '#6b4423');
    pxRect(ctx, sx - 150, sy + 42, 300, 3, '#a8743e');
    pxRect(ctx, sx - 138, sy + 52, 8, 12, '#5a3a22');
    pxRect(ctx, sx + 130, sy + 52, 8, 12, '#5a3a22');
    const items = (typeof TROPHIES !== 'undefined') ? TROPHIES : [];
    for (let i = 0; i < items.length; i++) {
      const tx = sx - 108 + i * 72;
      const tmeta = items[i];
      const entry = list.find(e => e.id === tmeta.id);
      const on = !!(entry && entry.unlocked);
      /* 받침 */
      pxRect(ctx, tx - 14, sy + 30, 28, 12, on ? '#8a5a35' : '#4a3220');
      if (!on) {
        ctx.save();
        ctx.globalAlpha = 0.35;
        pxRect(ctx, tx - 3, sy - 6, 6, 36, '#3a2416');
        ctx.restore();
        continue;
      }
      /* 트로피 — 금빛 컵 + 색 보석 */
      const col = tmeta.color;
      /* 받침대 */
      pxRect(ctx, tx - 13, sy + 22, 26, 10, '#6b4423');
      pxRect(ctx, tx - 13, sy + 22, 26, 3, '#a8743e');
      pxRect(ctx, tx - 9, sy + 14, 18, 9, '#c9a24a');
      /* 손잡이 */
      ctx.strokeStyle = '#e2c46a';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(tx - 11, sy - 8, 5.5, Math.PI * 0.55, Math.PI * 1.55); ctx.stroke();
      ctx.beginPath(); ctx.arc(tx + 11, sy - 8, 5.5, -Math.PI * 0.55, Math.PI * 0.45); ctx.stroke();
      /* 컵 */
      ctx.fillStyle = '#e2b03a';
      ctx.beginPath();
      ctx.moveTo(tx - 12, sy - 20);
      ctx.lineTo(tx + 12, sy - 20);
      ctx.lineTo(tx + 7, sy + 2);
      ctx.lineTo(tx - 7, sy + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fff0b0';
      ctx.beginPath();
      ctx.moveTo(tx - 9, sy - 18);
      ctx.lineTo(tx - 6, sy - 18);
      ctx.lineTo(tx - 3, sy + 0);
      ctx.lineTo(tx - 5, sy + 0);
      ctx.closePath();
      ctx.fill();
      /* 보석 */
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(tx, sy - 10, 4.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(tx - 1.4, sy - 11.4, 1.4, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.globalAlpha = 0.14 + 0.08 * Math.sin(t * 2 + i);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(tx, sy - 10, 24, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.restore();
    }
  },

  /* 마당 텃밭 — 6칸. plots 는 player.home.garden */
  drawHomeGarden(ctx, map, cam, t, plots, now) {
    const def = map.home || {};
    const spots = def.plots || [];
    if (!spots.length) return;
    /* 밭 전체 — 넓게 일군 흙과 나무 테두리 */
    const x0 = spots[0].x - 64, x1 = spots[spots.length - 1].x + 64;
    const gy = spots[0].y;
    const bx = x0 - cam.x;
    if (bx < GAME_W + 80 && bx + (x1 - x0) > -80) {
      pxRect(ctx, bx, gy - 16, x1 - x0, 26, '#6b4423');
      pxRect(ctx, bx + 4, gy - 14, x1 - x0 - 8, 20, '#7a4f28');
      /* 이랑 */
      for (let r = 0; r < 4; r++) pxRect(ctx, bx + 8, gy - 12 + r * 5, x1 - x0 - 16, 3, 'rgba(60,36,18,0.45)');
      /* 나무 테두리 기둥 */
      for (let sx = bx; sx <= bx + (x1 - x0); sx += 92) {
        pxRect(ctx, sx - 3, gy - 26, 6, 30, '#8a5a35');
        pxRect(ctx, sx - 4, gy - 28, 8, 4, '#a8743e');
      }
      pxRect(ctx, bx, gy - 28, x1 - x0, 4, '#8a5a35');
    }
    for (let i = 0; i < spots.length; i++) {
      const sp = spots[i];
      const sx = sp.x - cam.x;
      if (sx < -70 || sx > GAME_W + 70) continue;
      const plot = plots ? plots[i] : null;
      /* 칸 표시 */
      pxRect(ctx, sx - 30, sp.y - 12, 60, 4, 'rgba(40,24,12,0.35)');
      if (!plot) {
        /* 빈 칸 — 흙이 살짝 솟은 표시 */
        ctx.save();
        ctx.globalAlpha = 0.4 + 0.15 * Math.sin(t * 2 + i);
        pxRect(ctx, sx - 16, sp.y - 18, 32, 4, '#a8743e');
        pxRect(ctx, sx - 1.5, sp.y - 26, 3, 8, 'rgba(240,220,180,0.75)');
        ctx.restore();
        continue;
      }
      const seed = (typeof SEEDS !== 'undefined') ? SEEDS[plot.seed] : null;
      if (!seed) continue;
      const pr = (typeof Home !== 'undefined') ? Home.progress(plot, now) : 0;
      const ready = pr >= 1;
      const col = seed.color;
      /* 줄기·잎 — 성장 단계 */
      pxRect(ctx, sx - 1.5, sp.y - 16, 3, 14, '#3f7a34');
      if (pr > 0.18) {
        pxRect(ctx, sx - 12, sp.y - 22, 9, 6, '#5cc063');
        pxRect(ctx, sx + 4, sp.y - 20, 9, 6, '#6fd070');
      }
      if (pr > 0.45) {
        pxRect(ctx, sx - 15, sp.y - 30, 10, 7, '#6fd070');
        pxRect(ctx, sx + 6, sp.y - 32, 10, 7, '#7fe07a');
      }
      if (ready) {
        this.homeCrop(ctx, plot.seed, sx, sp.y, t + i);
        ctx.save();
        ctx.globalAlpha = 0.28 + 0.18 * Math.sin(t * 4 + i);
        ctx.strokeStyle = '#fff2b0';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(sx, sp.y - 30, 24, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      } else if (pr > 0.10) {
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.75;
        ctx.beginPath(); ctx.arc(sx, sp.y - 24, 3.4, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
      /* 물 준 표시 */
      if (plot.watered) {
        ctx.save();
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = '#8fd8ff';
        ctx.beginPath(); ctx.arc(sx + 24, sp.y - 38, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e8fbff';
        ctx.beginPath(); ctx.arc(sx + 23, sp.y - 39, 1.1, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      /* 성장 막대 */
      if (!ready) {
        pxRect(ctx, sx - 24, sp.y + 11, 48, 4, 'rgba(20,14,8,0.55)');
        pxRect(ctx, sx - 24, sp.y + 11, 48 * pr, 4, col);
      }
    }
  },

  /** 다 익은 작물 모양 — 씨앗별로 다르게 */
  homeCrop(ctx, seedId, x, y, tt) {
    if (seedId === 'golden_mushroom') {
      for (const [dx, s] of [[-10, 1], [9, 0.92], [0, 1.12]]) {
        const cy = y - 30 - (s === 1.12 ? 6 : 0);
        pxRect(ctx, x + dx - 2.5 * s, cy - 4, 5 * s, 10, '#f6e3b8');
        ctx.fillStyle = '#e2a018';
        ctx.beginPath(); ctx.ellipse(x + dx, cy - 6, 10 * s, 6 * s, 0, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#ffc23a';
        ctx.beginPath(); ctx.ellipse(x + dx, cy - 6, 8 * s, 4.4 * s, 0, Math.PI, 0); ctx.fill();
        pxRect(ctx, x + dx - 3, cy - 10, 2, 2, '#fff3b0');
      }
    } else if (seedId === 'maple_strawberry') {
      for (const [dx, dy] of [[-11, 0], [10, -4], [0, -12]]) {
        const cy = y - 28 + dy;
        ctx.fillStyle = '#e2462e';
        ctx.beginPath(); ctx.ellipse(x + dx, cy, 8, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff6a7a';
        ctx.beginPath(); ctx.ellipse(x + dx - 2, cy - 2, 4.5, 4, 0, 0, Math.PI * 2); ctx.fill();
        /* 꼭지 */
        pxRect(ctx, x + dx - 3, cy - 11, 6, 3, '#3f9a52');
        pxRect(ctx, x + dx - 1, cy - 13, 2, 3, '#5cc063');
        /* 씨앗 점 */
        pxRect(ctx, x + dx - 1, cy + 1, 1.6, 1.6, '#ffe0a8');
        pxRect(ctx, x + dx + 3, cy - 3, 1.6, 1.6, '#ffe0a8');
        pxRect(ctx, x + dx - 4, cy - 4, 1.6, 1.6, '#ffe0a8');
      }
    } else if (seedId === 'starlight_herb') {
      for (const [dx, dy] of [[-11, 0], [10, -4], [0, -12]]) {
        const cx = x + dx, cy = y - 34 + dy;
        pxRect(ctx, x + dx - 1, cy, 2, 12, '#4f8a3a');
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = '#b6c8ff';
        ctx.beginPath(); ctx.arc(cx, cy - 2, 10, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#dfe8ff';
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + i * Math.PI * 2 / 5;
          const r = i === 0 ? 8 : 4.5;
          if (i === 0) ctx.moveTo(cx + Math.cos(a) * 8, cy - 2 + Math.sin(a) * 8);
          else ctx.lineTo(cx + Math.cos(a) * r, cy - 2 + Math.sin(a) * r);
        }
        ctx.closePath(); ctx.fill();
        pxRect(ctx, cx - 1.5, cy - 4, 3, 3, '#ffffff');
      }
    } else if (seedId === 'rainbow_turnip') {
      for (const [dx, s] of [[-9, 0.9], [9, 1], [0, 1.15]]) {
        const cy = y - 26 - (s === 1.15 ? 4 : 0);
        ctx.fillStyle = '#f4f0ff';
        ctx.beginPath(); ctx.ellipse(x + dx, cy, 8 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#c58cff';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(x + dx - 6 * s, cy + 1); ctx.quadraticCurveTo(x + dx, cy + 3, x + dx + 6 * s, cy + 1); ctx.stroke();
        ctx.strokeStyle = '#8fd8ff';
        ctx.beginPath(); ctx.moveTo(x + dx - 5 * s, cy + 4); ctx.quadraticCurveTo(x + dx, cy + 6, x + dx + 5 * s, cy + 4); ctx.stroke();
        ctx.fillStyle = '#5cc063';
        ctx.beginPath(); ctx.moveTo(x + dx - 7, cy - 7); ctx.lineTo(x + dx - 2, cy - 9); ctx.lineTo(x + dx, cy - 6); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x + dx + 7, cy - 7); ctx.lineTo(x + dx + 2, cy - 9); ctx.lineTo(x + dx, cy - 6); ctx.closePath(); ctx.fill();
      }
    } else {
      /* 알 수 없는 씨앗 — 기본 열매 */
      ctx.fillStyle = '#e8a24a';
      ctx.beginPath(); ctx.arc(x, y - 32, 8, 0, Math.PI * 2); ctx.fill();
    }
  },

  drawHomeMailbox(ctx, box, cam, t) {
    const sx = box.x - cam.x;
    if (sx < -60 || sx > GAME_W + 60) return;
    const img = TileArt.prop('mailbox');
    if (img) {
      ctx.drawImage(img, Math.round(sx - img.width / 2), Math.round(box.y - 93));
      return;
    }
    pxRect(ctx, sx - 3, box.y - 54, 6, 54, '#6b4423');
    pxRect(ctx, sx - 14, box.y - 70, 28, 20, '#8f3f34');
    pxRect(ctx, sx - 14, box.y - 70, 28, 4, '#c9553f');
    pxRect(ctx, sx + 12, box.y - 76, 3, 12, '#ffe06a');
  },

  drawPlatforms(ctx, map, cam, t) {
    if (this.drawTiledPlatforms(ctx, map, cam, t)) return;
    const tt = t || 0;
    for (const pf of map.platforms) {
      if (pf.ground) continue;
      const x = pf.x - cam.x;
      if (x > GAME_W || x + pf.w < 0) continue;
      if (map.coastArt) {
        this.drawCoastPlatform(ctx, map, pf, cam, tt);
        continue;
      }
      // 그림자
      ctx.save();
      ctx.globalAlpha = 0.18;
      pxRect(ctx, x + 8, pf.y + pf.h + 2, pf.w - 16, 9, '#000');
      ctx.restore();
      // 흙 몸체
      pxRect(ctx, x + 4, pf.y + 4, pf.w - 8, pf.h + 8, map.soilTop || '#8a5a35');
      pxRect(ctx, x + 4, pf.y + 4, pf.w - 8, 5, map.soilMid || '#7a4d2c');
      pxRect(ctx, x + 8, pf.y + pf.h + 6, pf.w - 16, 5, map.soilBottom || '#5b3a21');
      // 흙 결
      for (let i = 8; i < pf.w - 8; i += 22) {
        pxRect(ctx, x + i, pf.y + 9 + (i % 3) * 2, 10, 2, 'rgba(0,0,0,0.12)');
      }
      // 잔디
      pxRect(ctx, x + 2, pf.y - 3, pf.w - 4, 9, map.grass || '#57b95a');
      pxRect(ctx, x + 2, pf.y - 3, pf.w - 4, 3, map.grassHi || '#7cd472');
      pxRect(ctx, x + 2, pf.y + 3, pf.w - 4, 3, map.grassDark || '#3d8f42');
      // 둥근 끝
      pxRect(ctx, x - 1, pf.y + 1, 8, 10, map.grass || '#57b95a');
      pxRect(ctx, x + pf.w - 7, pf.y + 1, 8, 10, map.grass || '#57b95a');
      pxRect(ctx, x - 1, pf.y + 1, 8, 3, map.grassHi || '#7cd472');
      pxRect(ctx, x + pf.w - 7, pf.y + 1, 8, 3, map.grassHi || '#7cd472');
      // 흔들리는 풀
      for (let i = 10; i < pf.w - 10; i += 30) {
        const gx = x + i + ((i * 7) % 11);
        const sway = Math.sin(tt * 1.7 + i) * 1.2;
        ctx.fillStyle = '#8fe08a';
        ctx.fillRect(Math.round(gx), pf.y - 7, 2, 4);
        ctx.fillRect(Math.round(gx + sway), pf.y - 10, 2, 4);
        ctx.fillStyle = '#5fb85e';
        ctx.fillRect(Math.round(gx) + 3, pf.y - 8, 2, 5);
      }
      // 아래로 늘어진 덩굴
      for (let i = 20; i < pf.w - 20; i += 52) {
        const vx = x + i;
        const len = 7 + ((i * 3) % 10);
        pxRect(ctx, vx, pf.y + pf.h + 4, 2, len, map.vine || '#2f6b35');
        pxRect(ctx, vx - 1.5, pf.y + pf.h + 4 + len, 5, 2.5, map.vineHi || '#3f8244');
      }
    }
  },

  drawCoastPlatform(ctx, map, pf, cam, t) {
    const x = pf.x - cam.x;
    const ship = map.id === 'shipwreck';
    ctx.save(); ctx.globalAlpha = 0.18; pxRect(ctx, x + 8, pf.y + pf.h + 3, pf.w - 16, 8, '#000'); ctx.restore();
    if (ship) {
      pxRect(ctx, x + 2, pf.y, pf.w - 4, pf.h + 10, '#4b3425');
      pxRect(ctx, x, pf.y - 5, pf.w, 9, '#89613f');
      pxRect(ctx, x + 2, pf.y - 5, pf.w - 4, 3, '#bd9363');
      for (let i = 14; i < pf.w - 8; i += 34) {
        pxRect(ctx, x + i, pf.y - 3, 2, pf.h + 8, 'rgba(40,28,22,0.54)');
        pxRect(ctx, x + i + 5, pf.y + 5 + (i % 3) * 2, 13, 2, 'rgba(221,179,126,0.17)');
      }
      pxRect(ctx, x + 8, pf.y + pf.h + 7, pf.w - 16, 4, '#2d2521');
    } else {
      pxRect(ctx, x + 4, pf.y + 3, pf.w - 8, pf.h + 9, '#666456');
      pxRect(ctx, x + 1, pf.y - 3, pf.w - 2, 8, '#879183');
      pxRect(ctx, x + 4, pf.y - 3, pf.w - 8, 2, '#c5c5a4');
      for (let i = 20; i < pf.w - 12; i += 48) {
        pxRect(ctx, x + i, pf.y + 8, 15, 2, 'rgba(228,226,198,0.18)');
        const sway = Math.sin(t * 1.3 + i) * 1.2;
        pxRect(ctx, x + i + 4 + sway, pf.y - 8, 2, 5, '#9eb8a2');
      }
    }
  },

  coastProp(ctx, d, cam, t) {
    const x = d.x - cam.x, y = d.y;
    if (x < -100 || x > GAME_W + 100) return;
    const spriteName = { buoy: 'buoy', anchor: 'anchor', driftwood: 'driftwood',
      lighthouse: 'lighthouse', mast: 'mast', lifeboat: 'lifeboat' }[d.type];
    const art = spriteName ? TileArt.prop(spriteName) : null;
    if (art) {
      ctx.save();
      if (d.type === 'buoy') {
        ctx.globalAlpha = 0.16;
        ctx.beginPath(); ctx.ellipse(x, y - 4, 22, 6, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#111'; ctx.fill(); ctx.globalAlpha = 1;
        ctx.drawImage(art, Math.round(x - art.width / 2),
          Math.round(y - art.height + 4 + Math.sin(t * 1.6 + x * 0.05) * 2));
      } else if (d.type === 'anchor') {
        ctx.globalAlpha = 0.18;
        ctx.beginPath(); ctx.ellipse(x, y - 3, 30, 6, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#111'; ctx.fill(); ctx.globalAlpha = 1;
        ctx.drawImage(art, Math.round(x - art.width / 2), Math.round(y - art.height + 3));
      } else if (d.type === 'driftwood') {
        ctx.drawImage(art, Math.round(x - art.width / 2), Math.round(y - art.height + 4));
      } else if (d.type === 'lighthouse') {
        ctx.drawImage(art, Math.round(x - art.width / 2), Math.round(y - art.height + 6));
        ctx.globalAlpha = 0.28 + Math.sin(t * 2) * 0.08;
        const beam = ctx.createLinearGradient(x, y - 140, x + 260, y - 210);
        beam.addColorStop(0, 'rgba(232,226,176,0.34)');
        beam.addColorStop(1, 'rgba(232,226,176,0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(x + 10, y - 140);
        ctx.lineTo(x + 268, y - 206);
        ctx.lineTo(x + 268, y - 142);
        ctx.closePath(); ctx.fill();
      } else if (d.type === 'mast') {
        ctx.drawImage(art, Math.round(x - art.width / 2), Math.round(y - art.height + 4));
      } else if (d.type === 'lifeboat') {
        ctx.drawImage(art, Math.round(x - art.width / 2), Math.round(y - art.height + 5));
      }
      ctx.restore();
      return;
    }
    ctx.save();
    if (d.type === 'buoy') {
      ctx.globalAlpha = 0.18; ctx.beginPath(); ctx.ellipse(x, y - 4, 24, 6, 0, 0, Math.PI * 2); ctx.fillStyle = '#111'; ctx.fill(); ctx.globalAlpha = 1;
      pxRect(ctx, x - 5, y - 38, 10, 34, '#9c493e'); pxRect(ctx, x - 8, y - 22, 16, 7, '#f0d4a5');
      pxRect(ctx, x - 3, y - 46 + Math.sin(t * 2 + x) * 2, 6, 9, '#e5b856');
      pxRect(ctx, x - 1, y - 52 + Math.sin(t * 2 + x) * 2, 2, 6, '#fff0bb');
    } else if (d.type === 'anchor') {
      ctx.strokeStyle = '#494e50'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, y - 42); ctx.lineTo(x, y - 10); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y - 43, 7, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 23, y - 20); ctx.quadraticCurveTo(x, y - 4, x + 23, y - 20); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 23, y - 20); ctx.lineTo(x - 29, y - 10); ctx.lineTo(x - 15, y - 12); ctx.moveTo(x + 23, y - 20); ctx.lineTo(x + 29, y - 10); ctx.lineTo(x + 15, y - 12); ctx.stroke();
      pxRect(ctx, x - 2, y - 43, 4, 5, '#b0b8b4');
    } else if (d.type === 'driftwood') {
      ctx.save(); ctx.translate(x, y - 8); ctx.rotate(-0.16);
      pxRect(ctx, -44, -5, 88, 10, '#684b35'); pxRect(ctx, -32, -11, 3, 22, '#795b3e');
      pxRect(ctx, 9, -10, 4, 20, '#533b2e'); pxRect(ctx, -35, -4, 72, 2, 'rgba(226,190,145,0.36)');
      ctx.restore();
    } else if (d.type === 'lighthouse') {
      pxRect(ctx, x - 17, y - 87, 34, 84, '#d7d1b8'); pxRect(ctx, x - 12, y - 80, 7, 69, '#b55a49');
      pxRect(ctx, x - 19, y - 91, 38, 8, '#523d37'); pxRect(ctx, x - 12, y - 108, 24, 17, '#744d43');
      pxRect(ctx, x - 9, y - 105, 18, 10, '#d6e4d4');
      ctx.globalAlpha = 0.3 + Math.sin(t * 2) * 0.08;
      const beam = ctx.createLinearGradient(x, y - 100, x + 260, y - 180);
      beam.addColorStop(0, 'rgba(232,226,176,0.34)'); beam.addColorStop(1, 'rgba(232,226,176,0)');
      ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(x + 8, y - 104); ctx.lineTo(x + 270, y - 172); ctx.lineTo(x + 270, y - 106); ctx.closePath(); ctx.fill();
    } else if (d.type === 'mast') {
      pxRect(ctx, x - 4, y - 210, 8, 212, '#5b4030'); pxRect(ctx, x - 2, y - 208, 2, 204, '#a47a4f');
      pxRect(ctx, x - 82, y - 144, 164, 5, '#60442f');
      ctx.fillStyle = '#b9c0b8'; ctx.beginPath(); ctx.moveTo(x - 4, y - 201); ctx.lineTo(x - 4, y - 72); ctx.lineTo(x - 74, y - 86); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7f9291'; ctx.beginPath(); ctx.moveTo(x + 5, y - 193); ctx.lineTo(x + 5, y - 82); ctx.lineTo(x + 63, y - 96); ctx.closePath(); ctx.fill();
      pxRect(ctx, x - 76, y - 92, 3, 6, '#554b42'); pxRect(ctx, x + 60, y - 101, 3, 6, '#554b42');
    } else if (d.type === 'lifeboat') {
      ctx.fillStyle = '#765338'; ctx.beginPath(); ctx.moveTo(x - 46, y - 12); ctx.lineTo(x + 48, y - 12); ctx.lineTo(x + 32, y + 2); ctx.lineTo(x - 28, y + 2); ctx.closePath(); ctx.fill();
      pxRect(ctx, x - 39, y - 16, 78, 5, '#b88a54');
      for (let i = -2; i <= 2; i++) pxRect(ctx, x + i * 14 - 2, y - 21, 4, 8, '#9f7849');
    } else if (d.type === 'questBoard') {
      pxRect(ctx, x - 25, y - 74, 7, 75, '#64472e'); pxRect(ctx, x + 18, y - 74, 7, 75, '#64472e');
      pxRect(ctx, x - 37, y - 81, 74, 53, '#8c633d'); pxRect(ctx, x - 33, y - 77, 66, 43, '#ead9b7');
      pxRect(ctx, x - 34, y - 83, 68, 5, '#b4834e');
      pxRect(ctx, x - 20, y - 68, 40, 3, '#855b35'); pxRect(ctx, x - 18, y - 58, 32, 2, '#a07648');
      pxRect(ctx, x + 21, y - 72, 4, 4, '#c43d36'); pxRect(ctx, x - 26, y - 73, 4, 4, '#c43d36');
      ctx.textAlign = 'center'; ctx.font = `bold 10px ${FONT}`; ctx.fillStyle = '#6b472b'; ctx.fillText('의뢰', x, y - 43);
    }
    ctx.restore();
  },

  /* v15 — 시나리오 1단계 오두막·수문 소품 (매각 상자 · 신발장 · 연습판 · 수문) */
  storyProp(ctx, d, cam, t) {
    const x = d.x - cam.x, y = d.y;
    if (x < -120 || x > GAME_W + 120) return;
    ctx.save();
    /* 이전 소품·장식이 남긴 합성·투명도에 영향받지 않게 초기화 */
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    if (d.type === 'saleBox') {
      /* 마당에 쌓아 둔 매각 상자 — 끈으로 묶인 채 */
      ctx.globalAlpha = 0.16;
      ctx.beginPath(); ctx.ellipse(x, y - 3, 30, 6, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#111'; ctx.fill(); ctx.globalAlpha = 1;
      pxRect(ctx, x - 27, y - 24, 54, 24, '#b98a56');
      pxRect(ctx, x - 27, y - 24, 54, 4, '#d8a86c');
      pxRect(ctx, x - 27, y - 12, 54, 2, '#9a6c3f');
      pxRect(ctx, x - 19, y - 46, 38, 22, '#c2915c');
      pxRect(ctx, x - 19, y - 46, 38, 3, '#e0b278');
      pxRect(ctx, x - 3, y - 46, 6, 22, '#8c5f36');
      pxRect(ctx, x - 3, y - 24, 6, 24, '#8c5f36');
      pxRect(ctx, x - 30, y - 34, 60, 2, '#6d4a2a');
    } else if (d.type === 'shoeRack') {
      /* 현관 신발장 — 밑에 가죽끈과 접힌 악보가 반쯤 */
      pxRect(ctx, x - 34, y - 30, 68, 30, '#7a5232');
      pxRect(ctx, x - 34, y - 30, 68, 4, '#a47344');
      pxRect(ctx, x - 30, y - 22, 28, 8, '#5f3f26');
      pxRect(ctx, x + 2, y - 22, 28, 8, '#5f3f26');
      pxRect(ctx, x - 24, y - 6, 40, 3, '#c9a06a');
      pxRect(ctx, x - 14, y - 4, 22, 5, '#efe0bd');
      pxRect(ctx, x - 12, y - 3, 18, 1, '#b9a37c');
    } else if (d.type === 'practiceBoard') {
      /* 오두막 연습판 — 건반과 줄이 그어진 나무판 */
      pxRect(ctx, x - 40, y - 16, 80, 14, '#6b4a2d');
      pxRect(ctx, x - 40, y - 16, 80, 2, '#a97a4a');
      for (let i = 0; i < 9; i++) pxRect(ctx, x - 38 + i * 9, y - 14, 7, 8, '#efe6d0');
      for (let i = 0; i < 4; i++) pxRect(ctx, x - 34 + i * 18, y - 14, 4, 5, '#3a2a1c');
      pxRect(ctx, x - 44, y - 20, 3, 18, '#5b3f26');
      pxRect(ctx, x + 41, y - 20, 3, 18, '#5b3f26');
    } else if (d.type === 'saplings') {
      /* 단비의 어린 묘목 — 작은 나무 세 그루와 물길 표시 */
      for (let i = 0; i < 3; i++) {
        const bx = x - 26 + i * 26;
        pxRect(ctx, bx - 2, y - 22, 4, 22, '#6b4a2d');
        ctx.fillStyle = '#7fd08a';
        ctx.beginPath(); ctx.ellipse(bx, y - 30, 12, 9, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#5fbf6c';
        ctx.beginPath(); ctx.ellipse(bx + 4, y - 25, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 0.5;
      pxRect(ctx, x - 44, y - 3, 88, 3, '#8fd8ff');
      ctx.globalAlpha = 1;
    } else if (d.type === 'rootSluice') {
      /* 갈라진 물길 — 돌로 막힌 수로와 새어 나오는 물 */
      pxRect(ctx, x - 40, y - 10, 80, 10, '#7a6a58');
      for (let i = 0; i < 5; i++) pxRect(ctx, x - 36 + i * 16, y - 26 - (i % 2) * 6, 16, 18, '#9a8a72');
      const seep = Math.sin(t * 2.0) * 2;
      ctx.globalAlpha = 0.6;
      pxRect(ctx, x - 40, y - 4 + seep, 80, 3, '#8fd8ff');
      ctx.globalAlpha = 1;
    } else if (d.type === 'tideLantern1' || d.type === 'tideLantern2' || d.type === 'tideLantern3') {
      /* 육지 유도등 — 철제 기둥 위의 둥근 등불 */
      pxRect(ctx, x - 3, y - 54, 6, 54, '#5a6a70');
      pxRect(ctx, x - 9, y - 58, 18, 5, '#48585e');
      const lit = (typeof Game !== 'undefined' && Game.player && Game.player.story && (Game.player.story.lanterns || 0) > 0);
      const glow = 0.35 + Math.sin(t * 3) * 0.08;
      ctx.globalAlpha = glow;
      ctx.fillStyle = lit ? '#ffe6a0' : '#7a8a90';
      ctx.beginPath(); ctx.arc(x, y - 66, 14, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = lit ? '#fff2c8' : '#9aa8ac';
      ctx.beginPath(); ctx.arc(x, y - 66, 8, 0, Math.PI * 2); ctx.fill();
    } else if (d.type === 'envelope1' || d.type === 'envelope2' || d.type === 'envelope3') {
      /* 바람에 날린 봉투 */
      const bob = Math.sin(t * 2.4 + d.x) * 5;
      ctx.save();
      ctx.translate(x, y - 46 + bob);
      ctx.rotate(Math.sin(t * 1.6 + d.x) * 0.18);
      pxRect(ctx, -13, -9, 26, 18, '#f4ead2');
      pxRect(ctx, -13, -9, 26, 2, '#d8c8a8');
      ctx.strokeStyle = '#c8b48a';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-13, -9); ctx.lineTo(0, 1); ctx.lineTo(13, -9); ctx.stroke();
      ctx.restore();
    } else if (d.type === 'postbox') {
      /* 반송함 — 뚜껑이 뜯긴 붉은 우편함 */
      pxRect(ctx, x - 16, y - 44, 32, 44, '#a8483c');
      pxRect(ctx, x - 18, y - 50, 36, 8, '#7f3228');
      pxRect(ctx, x - 11, y - 34, 22, 4, '#3a2018');
      pxRect(ctx, x + 10, y - 28, 6, 10, '#c8a04a');
    } else if (d.type === 'bell') {
      /* 계절종 — 종루에 매달린 큰 종 */
      pxRect(ctx, x - 2, y - 96, 4, 40, '#5a4a32');
      ctx.fillStyle = '#c8a04a';
      ctx.beginPath();
      ctx.moveTo(x - 26, y - 34);
      ctx.quadraticCurveTo(x - 24, y - 70, x, y - 74);
      ctx.quadraticCurveTo(x + 24, y - 70, x + 26, y - 34);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e0c078';
      ctx.beginPath(); ctx.ellipse(x, y - 32, 28, 7, 0, 0, Math.PI * 2); ctx.fill();
      pxRect(ctx, x - 5, y - 26, 10, 8, '#8a6a2a');
    } else if (d.type === 'scoreTable') {
      /* 종루의 악보대 — 경사진 받침과 펼친 악보 두 장 */
      pxRect(ctx, x - 26, y - 30, 4, 30, '#6b4a2d');
      pxRect(ctx, x + 22, y - 30, 4, 30, '#6b4a2d');
      ctx.save();
      ctx.translate(x, y - 34);
      ctx.rotate(-0.16);
      pxRect(ctx, -28, -18, 56, 20, '#efe0bd');
      pxRect(ctx, -28, -18, 56, 2, '#c8b48a');
      for (let i = 0; i < 4; i++) pxRect(ctx, -24, -13 + i * 4, 48, 1, '#a89a7c');
      pxRect(ctx, -1, -18, 2, 20, '#b09a76');
      ctx.restore();
    } else if (d.type === 'buyerCar') {
      /* 매수인의 차 — 마당에 들어온 낡은 승용차 */
      const body = '#4a5a6a';
      pxRect(ctx, x - 46, y - 26, 92, 20, body);
      pxRect(ctx, x - 30, y - 44, 56, 20, '#5a6a7a');
      pxRect(ctx, x - 24, y - 40, 22, 12, '#b8d8e8');
      pxRect(ctx, x + 2, y - 40, 22, 12, '#b8d8e8');
      for (const wx of [-28, 26]) {
        ctx.fillStyle = '#1a2028';
        ctx.beginPath(); ctx.arc(x + wx, y - 6, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8a9aa8';
        ctx.beginPath(); ctx.arc(x + wx, y - 6, 3, 0, Math.PI * 2); ctx.fill();
      }
      pxRect(ctx, x + 42, y - 20, 6, 5, '#ffe6a0');
    /* ---------------- 3단계 — 9~12장 이야기 지점 ---------------- */
    } else if (d.type === 'emptyChair') {
      /* 수호 단풍나무 아래 빈 의자 — 등받이에 천이 걸려 있고, 소리가 기다리는 듯 음표가 떠오른다 */
      pxRect(ctx, x - 20, y - 36, 40, 8, '#3a2412');
      pxRect(ctx, x - 18, y - 34, 36, 5, '#8a5f36');
      pxRect(ctx, x - 18, y - 50, 5, 18, '#8a5f36');
      pxRect(ctx, x + 13, y - 50, 5, 18, '#8a5f36');
      pxRect(ctx, x - 14, y - 46, 28, 3, '#a47344');
      pxRect(ctx, x - 16, y - 30, 4, 30, '#6b4a2d');
      pxRect(ctx, x + 12, y - 30, 4, 30, '#6b4a2d');
      ctx.globalAlpha = 0.62;
      pxRect(ctx, x - 22, y - 54, 10, 26, '#e8ddc4');
      ctx.globalAlpha = 1;
      const pulse = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.4));
      ctx.globalAlpha = pulse * 0.32;
      ctx.fillStyle = '#ffe6a0';
      ctx.beginPath(); ctx.ellipse(x, y - 38, 26, 28, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      /* 소리를 기다리는 음표 두 개 */
      for (let i = 0; i < 2; i++) {
        const k = (t * 0.42 + i * 0.5) % 1;
        ctx.globalAlpha = (1 - k) * 0.85;
        pxRect(ctx, x + (i ? 8 : -4), y - 60 - k * 30, 3, 3, '#ffe6a0');
        if (i === 0) pxRect(ctx, x - 1, y - 72 - k * 30, 2, 12, '#ffe6a0');
      }
      ctx.globalAlpha = 1;
    } else if (d.type === 'workbench') {
      /* 조율사의 작업대 — 걸린 기타와 톱니, 몸통의 금이 빛난다 */
      pxRect(ctx, x - 38, y - 26, 76, 6, '#6b4a2d');
      pxRect(ctx, x - 36, y - 20, 6, 20, '#553a22');
      pxRect(ctx, x + 30, y - 20, 6, 20, '#553a22');
      /* 세로로 세운 기타 */
      ctx.save();
      ctx.translate(x - 16, y - 24);
      ctx.rotate(-0.12);
      ctx.fillStyle = '#b07a42';
      ctx.beginPath(); ctx.ellipse(0, -10, 14, 17, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#d8a05e';
      ctx.beginPath(); ctx.ellipse(-3, -10, 9, 11, 0, 0, Math.PI * 2); ctx.fill();
      pxRect(ctx, -3, -54, 6, 32, '#8a5a2b');
      pxRect(ctx, -5, -58, 10, 6, '#5a3418');
      ctx.fillStyle = '#3a2412';
      ctx.beginPath(); ctx.arc(0, -10, 4, 0, Math.PI * 2); ctx.fill();
      const pulse = 0.35 + 0.4 * Math.abs(Math.sin(t * 2.2));
      ctx.globalAlpha = pulse;
      ctx.strokeStyle = '#c8b8ff';
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-6, -22); ctx.lineTo(5, -2); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.restore();
      /* 작업대 위 조율 도구 */
      pxRect(ctx, x + 14, y - 30, 2, 8, '#c8a04a');
      pxRect(ctx, x + 11, y - 32, 8, 2, '#c8a04a');
      pxRect(ctx, x + 26, y - 29, 2, 7, '#a88a5a');
    } else if (d.type === 'returnShip') {
      /* 「돌아오는 배」 — 부두에 정박한 작은 배 */
      const bob = Math.sin(t * 1.2) * 2;
      ctx.save();
      ctx.translate(x, y + bob);
      ctx.fillStyle = '#7a5232';
      ctx.beginPath();
      ctx.moveTo(-46, -20); ctx.quadraticCurveTo(0, 4, 46, -20);
      ctx.lineTo(38, -2); ctx.quadraticCurveTo(0, 12, -38, -2);
      ctx.closePath(); ctx.fill();
      pxRect(ctx, -42, -22, 84, 4, '#a47344');
      pxRect(ctx, -2, -62, 3, 42, '#6b4a2d');
      pxRect(ctx, 0, -58, 28, 20, '#efe0bd');
      pxRect(ctx, 0, -58, 28, 2, '#d8c8a8');
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = '#ffe6a0';
      ctx.beginPath(); ctx.arc(30, -34, 5, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.restore();
    } else if (d.type === 'homeMailbox') {
      /* 오두막 우편함 — 뚜껑 위로 편지 한 장 */
      pxRect(ctx, x - 12, y - 34, 24, 34, '#a8483c');
      pxRect(ctx, x - 14, y - 40, 28, 7, '#7f3228');
      pxRect(ctx, x - 7, y - 24, 14, 4, '#3a2018');
      pxRect(ctx, x - 2, y - 60, 2, 22, '#8a8a8a');
      ctx.save();
      ctx.translate(x + 2, y - 62);
      ctx.rotate(0.2);
      pxRect(ctx, -8, -5, 16, 10, '#f4ead2');
      ctx.restore();
    } else if (d.type === 'sluice') {
      /* 잠긴 수문 — 나무 기둥 두 개와 물이 넘치는 널빤지 */
      pxRect(ctx, x - 30, y - 62, 8, 62, '#6b4a2d');
      pxRect(ctx, x + 22, y - 62, 8, 62, '#6b4a2d');
      pxRect(ctx, x - 32, y - 66, 64, 7, '#8b6238');
      pxRect(ctx, x - 24, y - 44, 48, 36, '#8a6a44');
      for (let i = 0; i < 3; i++) pxRect(ctx, x - 24, y - 38 + i * 10, 48, 2, '#6d5233');
      pxRect(ctx, x - 4, y - 44, 8, 36, '#5b3f26');
      const spill = Math.sin(t * 2.2) * 2;
      ctx.globalAlpha = 0.55;
      pxRect(ctx, x - 26, y - 6 + spill, 52, 3, '#8fd8ff');
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  },

  drawQuestBoard(ctx, board, cam, t, nearby) {
    const img = TileArt.prop('questboard');
    const x = board.x - cam.x;
    if (img) {
      ctx.drawImage(img, Math.round(x - img.width / 2), Math.round(board.y - img.height + 3));
    } else {
      this.coastProp(ctx, { type: 'questBoard', x: board.x, y: board.y }, cam, t);
    }
    if (!nearby) return;
    const top = board.y - (img ? img.height : 84) - 26;
    pxRect(ctx, x - 54, top, 108, 22, 'rgba(255,245,214,0.95)');
    pxRect(ctx, x - 54, top, 108, 2, '#c69a57');
    ctx.save(); ctx.textAlign = 'center'; ctx.font = `bold 11px ${FONT}`; ctx.fillStyle = '#55402b';
    ctx.fillText('↑ 의뢰 보기', x, top + 15); ctx.restore();
  },

  drawLadder(ctx, l, cam, t, map) {
    if (this.drawTiledLadder(ctx, l, cam, t, map)) return;
    const x = l.x - cam.x;
    if (x < -40 || x > GAME_W + 40) return;
    // 그림자
    ctx.save();
    ctx.globalAlpha = 0.14;
    pxRect(ctx, x - 10, l.bottom - 2, 22, 4, '#000');
    ctx.restore();
    // 기둥
    pxRect(ctx, x - 11, l.top, 4, l.bottom - l.top, '#a8713c');
    pxRect(ctx, x - 11, l.top, 1.5, l.bottom - l.top, '#c78f52');
    pxRect(ctx, x + 7, l.top, 4, l.bottom - l.top, '#8f5d2f');
    pxRect(ctx, x + 9.5, l.top, 1.5, l.bottom - l.top, '#6f4522');
    // 발판
    for (let y = l.top + 6; y < l.bottom; y += 15) {
      pxRect(ctx, x - 10, y, 20, 4, '#c58a4c');
      pxRect(ctx, x - 10, y, 20, 1.6, '#e0a866');
      pxRect(ctx, x - 10, y + 3, 20, 1, 'rgba(0,0,0,0.18)');
    }
    // 고정 앵커
    pxRect(ctx, x - 13, l.top - 5, 26, 6, '#7b4d27');
    pxRect(ctx, x - 13, l.top - 5, 26, 2, '#a3703c');
    // 이끼
    pxRect(ctx, x - 12, l.bottom - 18, 4, 5, 'rgba(90,180,90,0.45)');
    pxRect(ctx, x + 8, l.top + 24, 3, 6, 'rgba(90,180,90,0.35)');
  },

  drawPortal(ctx, portal, cam, t, nearby) {
    const x = portal.x + portal.w / 2 - cam.x;
    const baseY = portal.y + portal.h;
    if (x < -100 || x > GAME_W + 100) return;
    const cy = portal.y + portal.h / 2;
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
    const danger = !!portal.danger;

    // 바닥 석재
    pxRect(ctx, x - 36, baseY - 11, 72, 13, '#5d6b78');
    pxRect(ctx, x - 36, baseY - 11, 72, 4, '#94a6b3');
    pxRect(ctx, x - 30, baseY - 1, 60, 3, '#3f4a55');

    ctx.save();
    // 빛무리
    const gr = ctx.createRadialGradient(x, cy, 4, x, cy, 78);
    if (danger) {
      gr.addColorStop(0, 'rgba(255,150,120,0.45)');
      gr.addColorStop(0.5, 'rgba(200,80,90,0.16)');
      gr.addColorStop(1, 'rgba(160,50,60,0)');
    } else {
      gr.addColorStop(0, 'rgba(140,245,255,0.55)');
      gr.addColorStop(0.5, 'rgba(70,190,255,0.18)');
      gr.addColorStop(1, 'rgba(70,190,255,0)');
    }
    ctx.fillStyle = gr;
    ctx.fillRect(x - 82, cy - 82, 164, 164);

    // 석조 아치
    ctx.strokeStyle = '#7c8b99';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(x, cy, 30, 40, 0, Math.PI * 0.92, Math.PI * 2.08);
    ctx.stroke();
    ctx.strokeStyle = '#a8b8c6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(x, cy, 30, 40, 0, Math.PI * 0.95, Math.PI * 2.05);
    ctx.stroke();

    // 포탈 몸통
    for (let i = 3; i >= 0; i--) {
      const sc = 1 + i * 0.07;
      ctx.globalAlpha = i === 0 ? 0.95 : 0.3 - i * 0.06;
      ctx.fillStyle = i === 0 ? (danger ? '#ffd8cc' : '#c8f9ff') : (danger ? '#ff8a86' : '#63d6ff');
      ctx.beginPath();
      ctx.ellipse(x, cy, 20 * sc, 30 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // 소용돌이
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const a0 = t * 2 + i * 2.1;
      ctx.beginPath();
      ctx.ellipse(x, cy, 12, 22, 0, a0, a0 + 1.9);
      ctx.stroke();
    }
    // 룬 문자
    ctx.globalAlpha = 0.35 + 0.4 * pulse;
    ctx.fillStyle = danger ? '#ffd0b0' : '#d8fbff';
    for (let i = 0; i < 6; i++) {
      const a = t * 0.9 + i * 1.05;
      pxRect(ctx, x + Math.cos(a) * 26 - 1, cy + Math.sin(a) * 34 - 1, 2.5, 2.5, danger ? '#ffd0b0' : '#d8fbff');
    }
    ctx.globalAlpha = 1;
    // 반짝이
    for (let i = 0; i < 8; i++) {
      const a = t * 1.6 + i * 0.79;
      const px2 = x + Math.cos(a) * (24 + (i % 3) * 5);
      const py2 = cy + Math.sin(a * 1.3) * (30 + (i % 2) * 6);
      ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 3 + i));
      pxRect(ctx, px2, py2, 3, 3, '#eafcff');
    }
    ctx.restore();

    // 안내 표지
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `bold 13px ${FONT}`;
    const label = portal.label || '';
    const tw = ctx.measureText(label).width;
    ctx.globalAlpha = nearby ? 1 : 0.72;
    pxRect(ctx, x - tw / 2 - 9, portal.y - 46, tw + 18, 23, 'rgba(20,30,45,0.75)');
    pxRect(ctx, x - tw / 2 - 9, portal.y - 46, tw + 18, 2, danger ? 'rgba(255,150,120,0.9)' : 'rgba(150,240,255,0.85)');
    ctx.fillStyle = '#dff7ff';
    ctx.fillText(label, x, portal.y - 29);
    ctx.restore();

    if (nearby) {
      const bob = Math.sin(t * 5) * 3;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = `bold 13px ${FONT}`;
      pxRect(ctx, x - 46, portal.y - 84 + bob, 92, 25, 'rgba(255,240,180,0.95)');
      pxRect(ctx, x - 46, portal.y - 84 + bob, 92, 2, '#e0a33a');
      ctx.fillStyle = '#5a3a10';
      ctx.fillText('↑ 포탈 이동', x, portal.y - 66 + bob);
      ctx.restore();
    }
  },

  /* ============================================================
     마을 소품
     ============================================================ */
  house(ctx, x, baseY, s, cam, t) {
    const sx = x - cam.x;
    if (sx < -280 || sx > GAME_W + 280) return;
    const cabin = TileArt.prop('cabin');
    if (cabin) {
      const w = Math.round(cabin.width * s);
      const h = Math.round(cabin.height * s);
      ctx.drawImage(cabin, Math.round(sx - w / 2), Math.round(baseY - h + 4 * s), w, h);
      return;
    }
    const w = 150 * s, h = 96 * s;
    // 그림자
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#1a2a18';
    ctx.beginPath();
    ctx.ellipse(sx, baseY + 1, w * 0.62, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // 벽
    pxRect(ctx, sx - w / 2, baseY - h, w, h, '#e0b075');
    pxRect(ctx, sx - w / 2, baseY - h, w, 4, '#c08e56');
    pxRect(ctx, sx - w / 2, baseY - h, 5, h, '#c9965c');
    for (let i = 0; i < 5; i++) pxRect(ctx, sx - w / 2 + 7, baseY - h + 18 + i * (h / 6), w - 14, 2, 'rgba(120,80,40,0.22)');
    // 지붕
    ctx.fillStyle = '#a83a33';
    ctx.beginPath();
    ctx.moveTo(sx - w / 2 - 20, baseY - h);
    ctx.lineTo(sx, baseY - h - 66 * s);
    ctx.lineTo(sx + w / 2 + 20, baseY - h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c9503f';
    ctx.beginPath();
    ctx.moveTo(sx - w / 2 - 16, baseY - h - 4);
    ctx.lineTo(sx - 8, baseY - h - 54 * s);
    ctx.lineTo(sx + 2, baseY - h - 54 * s);
    ctx.lineTo(sx - w / 2 + 2, baseY - h - 4);
    ctx.closePath();
    ctx.fill();
    // 기와 결
    ctx.strokeStyle = 'rgba(90,30,26,0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i < 5; i++) {
      const yy = baseY - h - 10 - i * 11 * s;
      const half = (w / 2 + 20) * (1 - (i * 11 * s) / (66 * s));
      ctx.beginPath();
      ctx.moveTo(sx - half, yy);
      ctx.lineTo(sx + half, yy);
      ctx.stroke();
    }
    pxRect(ctx, sx - w / 2 - 22, baseY - h - 8, w + 44, 8, '#8f2f2a');
    pxRect(ctx, sx - w / 2 - 22, baseY - h - 8, w + 44, 2, '#b2453a');
    // 문
    pxRect(ctx, sx - 19, baseY - 54, 38, 54, '#6b4423');
    pxRect(ctx, sx - 19, baseY - 54, 38, 3, '#8b5c33');
    pxRect(ctx, sx - 16, baseY - 50, 32, 47, '#7a4f28');
    pxRect(ctx, sx + 11, baseY - 29, 4, 4, '#ffd76a');
    // 창
    const flick = 0.85 + 0.15 * Math.sin(t * 3.1 + x);
    pxRect(ctx, sx - 58, baseY - 78, 28, 26, '#8a5a2b');
    ctx.globalAlpha = flick;
    pxRect(ctx, sx - 56, baseY - 76, 24, 22, '#ffe29a');
    pxRect(ctx, sx - 56, baseY - 76, 24, 6, '#fff3c8');
    ctx.globalAlpha = 1;
    pxRect(ctx, sx - 45, baseY - 76, 2, 22, '#7a4d27');
    pxRect(ctx, sx - 56, baseY - 65, 24, 2, '#7a4d27');
    // 창가 화분
    pxRect(ctx, sx - 54, baseY - 52, 20, 5, '#a4542e');
    pxRect(ctx, sx - 52, baseY - 58, 4, 6, '#4f9c53');
    pxRect(ctx, sx - 46, baseY - 57, 4, 5, '#63b361');
    pxRect(ctx, sx - 38, baseY - 56, 3, 4, '#4f9c53');
    pxRect(ctx, sx - 50, baseY - 60, 3, 3, '#ff7fa3');
    // 굴뚝 + 연기
    pxRect(ctx, sx + 36, baseY - h - 62, 16, 28, '#8f5d3a');
    pxRect(ctx, sx + 36, baseY - h - 62, 16, 4, '#a57049');
    for (let i = 0; i < 4; i++) {
      const a = (t * 0.3 + i * 0.25) % 1;
      ctx.globalAlpha = (1 - a) * 0.45;
      pixelCircle(ctx, sx + 44 + Math.sin(a * 6 + i) * 9, baseY - h - 66 - a * 52, 5 + a * 9, '#ffffff');
      ctx.globalAlpha = 1;
    }
    // 처마 등롱
    pxRect(ctx, sx - w / 2 + 18, baseY - h + 6, 8, 10, '#e05a3a');
    pxRect(ctx, sx - w / 2 + 18, baseY - h + 4, 8, 2, '#5a3a1a');
  },

  drawTownBuildingFallback(ctx, building, sx, baseY, t) {
    const x = sx - building.w / 2;
    const y = baseY - building.h;
    try {
      ctx.save();
      ctx.globalAlpha = 0.94;
      ctx.fillStyle = 'rgba(38,54,35,0.22)';
      ctx.beginPath();
      ctx.ellipse(sx, baseY + 1, building.w * 0.46, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      if (building.id === 'healer') {
        ctx.fillStyle = '#e9d9b5';
        ctx.fillRect(x + 28, y + 74, building.w - 56, building.h - 74);
        ctx.fillStyle = '#587a48';
        ctx.beginPath(); ctx.moveTo(x + 10, y + 78); ctx.lineTo(sx, y + 6); ctx.lineTo(x + building.w - 10, y + 78); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#7c6142'; ctx.fillRect(sx - 18, baseY - 59, 36, 59);
        ctx.fillStyle = '#ffe29a'; ctx.fillRect(x + 50, baseY - 115, 30, 27);
        ctx.fillStyle = '#a25838'; ctx.fillRect(x + 36, baseY - 49, 24, 10);
        ctx.fillStyle = '#77b16d'; ctx.fillRect(x + 39, baseY - 63, 6, 14); ctx.fillRect(x + 50, baseY - 66, 6, 17);
      } else if (building.id === 'shop') {
        ctx.fillStyle = '#ead2aa';
        ctx.fillRect(x + 24, y + 72, building.w - 48, building.h - 72);
        ctx.fillStyle = '#874834';
        ctx.beginPath(); ctx.moveTo(x + 7, y + 76); ctx.lineTo(sx, y + 12); ctx.lineTo(x + building.w - 7, y + 76); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#f5dfb5'; ctx.fillRect(x + 53, baseY - 118, building.w - 106, 39);
        ctx.fillStyle = '#b94e40'; ctx.fillRect(x + 49, baseY - 124, building.w - 98, 12);
        for (let i = 0; i < 5; i++) ctx.fillRect(x + 58 + i * ((building.w - 118) / 4), baseY - 124, 7, 12);
        ctx.fillStyle = '#704a2c'; ctx.fillRect(sx - 32, baseY - 56, 64, 56);
        ctx.fillStyle = '#d5a653'; ctx.fillRect(sx - 42, baseY - 62, 84, 8);
        ctx.fillStyle = '#9d7042'; ctx.fillRect(x + 12, baseY - 39, 25, 39); ctx.fillRect(x + building.w - 39, baseY - 35, 27, 35);
      } else {
        ctx.fillStyle = '#68452b';
        ctx.fillRect(x + 21, y + 54, 23, building.h - 54);
        ctx.fillRect(x + building.w - 44, y + 54, 23, building.h - 54);
        ctx.fillRect(x + 12, y + 44, building.w - 24, 24);
        ctx.fillStyle = '#9b6334';
        ctx.fillRect(x + 12, y + 44, building.w - 24, 7);
        ctx.fillStyle = '#d54a3e';
        ctx.beginPath(); ctx.moveTo(sx, y + 69); ctx.lineTo(sx - 23, y + 44); ctx.lineTo(sx + 23, y + 44); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffd978'; ctx.fillRect(sx - 5, y + 68, 10, 24);
        ctx.fillStyle = '#ef8b42'; ctx.fillRect(sx - 12, y + 91, 24, 18);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    } catch (e) {
      try { ctx.restore(); } catch (_) { /* 컨텍스트가 일부만 구현된 테스트 환경 */ }
    }
  },

  drawTownBuildings(ctx, map, cam, t, lv) {
    if (!ctx || !map || map.id !== 'town') return;
    const baseY = map.groundY + 8;
    for (const building of TOWN_BUILDINGS) {
      const sx = building.x - (cam && Number(cam.x) || 0);
      if (sx + building.w / 2 < 0 || sx - building.w / 2 > GAME_W) continue;
      let drawn = false;
      try {
        const image = TownSheet.readyImage(building.id);
        if (image) {
          ctx.drawImage(image, sx - building.w / 2, baseY - building.h, building.w, building.h);
          drawn = true;
        }
      } catch (e) { drawn = false; }
      if (!drawn) {
        try { this.drawTownBuildingFallback(ctx, building, sx, baseY, t || 0); } catch (e) { /* 월드 렌더는 계속 */ }
      }
    }
  },

  townDecor(ctx, map, cam, t, lv) {
    if (!ctx || !map || map.id !== 'town' || Number(lv) < 2) return;
    const baseY = map.groundY + 8;
    const sx = (x) => x - (cam && Number(cam.x) || 0);
    try {
      ctx.save();
      if (lv >= 2) {
        /* 오두막과 가게 사이의 현수막 줄과 단풍 깃발 */
        pxStroke(ctx, sx(566), baseY - 147, sx(675), baseY - 147, 3, '#6b4226');
        for (let i = 0; i < 6; i++) {
          const x = sx(575 + i * 19);
          const y = baseY - 145;
          ctx.fillStyle = i % 2 ? '#e45a43' : '#f4c75f';
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 12, y + 2); ctx.lineTo(x + 6, y + 18 + (i % 2) * 4); ctx.closePath(); ctx.fill();
          pxRect(ctx, x + 2, y + 2, 2, 6, '#fff0be');
        }
        /* 광장 화분과 등불 */
        for (const x of [535, 818]) {
          pxRect(ctx, sx(x) - 12, baseY - 22, 24, 15, '#a85838');
          pxRect(ctx, sx(x) - 14, baseY - 24, 28, 4, '#d49b58');
          for (let i = 0; i < 4; i++) {
            const leafX = sx(x) - 8 + i * 5;
            pxStroke(ctx, leafX, baseY - 22, leafX + (i - 1.5) * 3, baseY - 39 - (i % 2) * 5, 3, i % 2 ? '#4f9a56' : '#79bd69');
          }
        }
        for (const x of [625, 882]) {
          const lx = sx(x), ly = baseY - 112 + Math.sin(t * 2 + x) * 2;
          pxStroke(ctx, lx, ly - 17, lx, ly - 6, 2, '#765033');
          pxRect(ctx, lx - 6, ly - 6, 12, 15, '#9b4530');
          pxRect(ctx, lx - 4, ly - 4, 8, 10, '#ffd77c');
        }
      }
      if (lv >= 3) {
        /* 아치 위 왕실 페넌트 */
        pxStroke(ctx, sx(895), baseY - 183, sx(985), baseY - 183, 3, '#7b4b2a');
        for (let i = 0; i < 4; i++) {
          const x = sx(900 + i * 24);
          const sway = Math.sin(t * 2.4 + i) * 2;
          ctx.fillStyle = i % 2 ? '#b63432' : '#f2c75e';
          ctx.beginPath(); ctx.moveTo(x, baseY - 181); ctx.lineTo(x + 15, baseY - 180); ctx.lineTo(x + 8 + sway, baseY - 160); ctx.closePath(); ctx.fill();
          pxRect(ctx, x + 5, baseY - 178, 3, 8, '#fff0be');
        }
        /* 아치 기둥의 축제 리본 (가게 앞을 가로지르지 않게 기둥에만) */
        for (const x of [872, 1004]) {
          const bx = sx(x), by = baseY - 166 + Math.sin(t * 2 + x) * 1.5;
          pxRect(ctx, bx - 3, by - 4, 6, 8, '#d64a43');
          ctx.fillStyle = '#f2c75e';
          ctx.beginPath(); ctx.arc(bx, by, 3, 0, Math.PI * 2); ctx.fill();
          pxStroke(ctx, bx - 3, by + 1, bx - 9, by + 9, 2, '#d64a43');
          pxStroke(ctx, bx + 3, by + 1, bx + 9, by + 9, 2, '#d64a43');
        }
        /* 결정적인 낙엽 가루와 반짝임 */
        for (let i = 0; i < 12; i++) {
          const phase = t * (0.55 + (i % 4) * 0.08) + i * 1.7;
          const x = sx(510 + (i * 73) % 510) + Math.sin(phase) * 9;
          const y = baseY - 24 - ((phase * 21 + i * 13) % 128);
          ctx.globalAlpha = 0.48 + 0.4 * Math.abs(Math.sin(phase * 2));
          pxRect(ctx, x, y, i % 3 === 0 ? 4 : 3, 3, i % 2 ? '#e3523f' : '#f4bd58');
          if (i % 4 === 0) {
            pxRect(ctx, x - 2, y - 3, 2, 2, '#fff1b5');
            pxRect(ctx, x + 4, y - 1, 2, 2, '#fff1b5');
          }
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    } catch (e) {
      try { ctx.restore(); } catch (_) { /* 컨텍스트가 일부만 구현된 테스트 환경 */ }
    }
  },

  fence(ctx, x, baseY, cam, n, t) {
    const img = TileArt.prop('fence');
    const sx0 = x - cam.x;
    if (img) {
      for (let i = 0; i < n; i++) {
        const sx = sx0 + i * 22 - 2;
        if (sx < -50 || sx > GAME_W + 50) continue;
        ctx.drawImage(img, Math.round(sx), Math.round(baseY - 33));
      }
      return;
    }
    for (let i = 0; i < n; i++) {
      const sx = sx0 + i * 26;
      if (sx < -20 || sx > GAME_W + 20) continue;
      pxRect(ctx, sx, baseY - 23, 6, 23, '#b5824b');
      pxRect(ctx, sx, baseY - 23, 2, 23, '#d7a469');
      pxRect(ctx, sx - 1, baseY - 25, 8, 3, '#8a5f34');
    }
    if (sx0 > -400 && sx0 < GAME_W + 200) {
      pxRect(ctx, sx0, baseY - 19, n * 26, 4, '#a67337');
      pxRect(ctx, sx0, baseY - 19, n * 26, 1, '#c9945a');
      pxRect(ctx, sx0, baseY - 10, n * 26, 4, '#a67337');
    }
  },

  signpost(ctx, x, baseY, cam, text) {
    const sx = x - cam.x;
    if (sx < -120 || sx > GAME_W + 120) return;
    const img = TileArt.prop('sign');
    if (img) {
      const y = Math.round(baseY - 90);
      ctx.drawImage(img, Math.round(sx - img.width / 2), y);
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = `bold 11px ${FONT}`;
      ctx.fillStyle = '#6b472b';
      ctx.fillText(text, Math.round(sx + 1), y + 45);
      ctx.restore();
      return;
    }
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#1a2a18';
    ctx.beginPath();
    ctx.ellipse(sx, baseY + 1, 16, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    pxRect(ctx, sx - 3, baseY - 48, 6, 48, '#8b5a2b');
    pxRect(ctx, sx - 3, baseY - 48, 2, 48, '#b07b44');
    pxRect(ctx, sx - 42, baseY - 68, 84, 25, '#c9945a');
    pxRect(ctx, sx - 42, baseY - 68, 84, 3, '#e8bb80');
    pxRect(ctx, sx - 42, baseY - 46, 84, 3, '#8b5a2b');
    ctx.save();
    ctx.fillStyle = '#5b3714';
    ctx.font = `bold 11px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(text, sx, baseY - 51);
    ctx.restore();
  },

  lamp(ctx, x, baseY, cam, t) {
    const sx = x - cam.x;
    if (sx < -48 || sx > GAME_W + 48) return;
    const img = TileArt.prop('lamp');
    if (img) {
      const y = Math.round(baseY - 101);
      const g = 0.6 + 0.4 * Math.sin(t * 2.6 + x * 0.05);
      ctx.save();
      ctx.globalAlpha = 0.42 * g;
      const rg = ctx.createRadialGradient(sx, baseY - 81, 2, sx, baseY - 81, 62);
      rg.addColorStop(0, 'rgba(255,228,150,0.95)');
      rg.addColorStop(0.45, 'rgba(255,210,110,0.26)');
      rg.addColorStop(1, 'rgba(255,200,90,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(sx - 66, baseY - 146, 132, 132);
      ctx.restore();
      ctx.drawImage(img, Math.round(sx - img.width / 2), y);
      for (let i = 0; i < 3; i++) {
        const a = (t * 0.5 + i * 0.33) % 1;
        ctx.globalAlpha = (1 - a) * 0.55;
        pxRect(ctx, sx + Math.sin(a * 9 + i) * 4, baseY - 84 - a * 16, 2, 2, '#ffe9a8');
      }
      ctx.globalAlpha = 1;
      return;
    }
    pxRect(ctx, sx - 2, baseY - 64, 4, 64, '#454b57');
    pxRect(ctx, sx - 2, baseY - 64, 1.5, 64, '#6b7280');
    pxRect(ctx, sx - 8, baseY - 4, 16, 4, '#363b45');
    pxRect(ctx, sx - 8, baseY - 76, 16, 14, '#3a3f49');
    pxRect(ctx, sx - 8, baseY - 76, 16, 2, '#5a616c');
    const g = 0.6 + 0.4 * Math.sin(t * 2.6 + x * 0.05);
    ctx.save();
    ctx.globalAlpha = 0.5 * g;
    const rg = ctx.createRadialGradient(sx, baseY - 70, 2, sx, baseY - 70, 56);
    rg.addColorStop(0, 'rgba(255,228,150,0.95)');
    rg.addColorStop(0.45, 'rgba(255,210,110,0.28)');
    rg.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(sx - 60, baseY - 130, 120, 120);
    ctx.restore();
    pxRect(ctx, sx - 5, baseY - 73, 10, 9, '#ffe9a8');
    pxRect(ctx, sx - 3, baseY - 71, 6, 5, '#fffbe8');
    // 불티
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const a = (t * 0.5 + i * 0.33) % 1;
      ctx.globalAlpha = (1 - a) * 0.6;
      pxRect(ctx, sx + Math.sin(a * 9 + i) * 4, baseY - 74 - a * 16, 2, 2, '#ffe9a8');
    }
    ctx.restore();
  },

  /* ============================================================
     NPC
     ============================================================ */
  /* ============================================================
     v7 — 캐릭터/NPC 렌더 (고해상도 SD 도트)
     ============================================================ */
  drawNpc(ctx, npc, cam, t) {
    const sx = npc.x - cam.x;
    if (sx < -140 || sx > GAME_W + 140) return;
    if (npc._sdT !== t) npc._sdT = t;
    /* 3단계 — 잔향의 주민은 원래 주민의 시트를 반투명·푸른 기운으로 그린다 */
    const echo = !!(typeof ECHO_NPC_TYPES !== 'undefined' && ECHO_NPC_TYPES[npc.type]);
    const drawType = echo ? ECHO_NPC_TYPES[npc.type] : npc.type;
    const ghostBob = echo ? Math.sin(t * 1.35 + (npc.x || 0) * 0.02) * 3 : 0;
    const sheetConfig = NPC_SHEET_CONFIG[drawType];
    const sheetImage = NpcSheet.readyImage(drawType);
    if (echo) {
      ctx.save();
      const pulse = 0.5 + 0.5 * Math.sin(t * 1.8 + (npc.x || 0) * 0.03);
      const glow = ctx.createRadialGradient(sx, npc.y - 42 + ghostBob, 4, sx, npc.y - 42 + ghostBob, 46);
      glow.addColorStop(0, `rgba(150,230,255,${0.16 + pulse * 0.10})`);
      glow.addColorStop(1, 'rgba(120,200,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(sx, npc.y - 42 + ghostBob, 46, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    if (sheetImage && sheetConfig) {
      const col = Math.floor(t * 6.5) % 5;
      ctx.save();
      if (echo) ctx.globalAlpha = 0.52;
      ctx.translate(Math.round(sx), Math.round(npc.y + ghostBob));
      ctx.scale(0.5, 0.5);
      ctx.translate(-sheetConfig.anchorX, -sheetConfig.anchorY);
      ctx.drawImage(
        sheetImage,
        col * sheetConfig.cellW, 0, sheetConfig.cellW, sheetConfig.cellH,
        0, 0, sheetConfig.cellW, sheetConfig.cellH
      );
      ctx.restore();
    } else {
      /* 폴백 */
      const bucket = Math.floor(t * 2) % 16;
      const blink = ((t * 0.72 + (npc.x || 0) * 0.011) % 3.7) < 0.13;
      const bob = Math.round(Math.sin(t * 1.9 + (npc.x || 0) * 0.02) * 1.4) / 2;
      const key = drawType + '|' + bucket + '|' + (blink ? 1 : 0) + '|' + bob;
      let S = SD_NPC_CACHE[key];
      if (!S) {
        S = sd_npc(npc, t);
        S.outline(SDC.dark, 1, 1);
        const keys = Object.keys(SD_NPC_CACHE);
        if (keys.length > 24) delete SD_NPC_CACHE[keys[0]];
        SD_NPC_CACHE[key] = S;
      }

      ctx.save();
      if (echo) ctx.globalAlpha = 0.52;
      ctx.translate(Math.round(sx), Math.round(npc.y + ghostBob));
      ctx.translate(-SD_ANCHOR_X, -SD_ANCHOR_Y);
      S.blit(ctx, 0, 0);
      ctx.restore();
    }

    // 지팡이/랜턴/별가루 빛무리 — NPC별 손 위치
    const glowCfg = NPC_GLOW[drawType] || NPC_GLOW.shop;
    ctx.save();
    {
      const off = sheetImage ? glowCfg.sheet : glowCfg.fallback;
      const pulse = 0.5 + 0.5 * Math.sin(t * 3);
      ctx.globalAlpha = (echo ? 0.20 : npc.type === 'shop' ? 0.1 : 0.13) + pulse * (npc.type === 'shop' ? 0.05 : 0.1);
      const gx = sx + off[0];
      const gy = npc.y - off[1];
      const radius = glowCfg.r + pulse * 3;
      const gradient = ctx.createRadialGradient(gx, gy, 1, gx, gy, radius);
      gradient.addColorStop(0, `rgba(${glowCfg.color},0.95)`);
      gradient.addColorStop(1, `rgba(${glowCfg.color},0)`);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(gx, gy, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 이름표
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `bold 11px ${FONT}`;
    ctx.fillStyle = 'rgba(16,22,32,0.62)';
    const tw = ctx.measureText(npc.name).width;
    const tagLift = this.npcTagLift(npc);
    ctx.fillRect(sx - tw / 2 - 6, npc.y - 96 - tagLift, tw + 12, 18);
    ctx.fillStyle = NPC_TAG_COLOR[npc.type] || '#b6ffd4';
    ctx.fillText(npc.name, sx, npc.y - 82 - tagLift);
    ctx.restore();
  },

  /* 무기 스타일 데이터 (아이콘·테스트 호환) */
  weaponStyle(id) {
    switch (id) {
      case 'wood_sword':
        return {
          kind: 'wood', blade: '#d2a86e', bladeHi: '#eccb96', bladeSh: '#a87c46',
          edge: '#f0dcae', guard: '#8a5a2b', guardHi: '#b8834a', grip: '#5f3a1c', gripHi: '#8a5c33',
          len: 13, glow: null
        };
      case 'steel_sword':
        return {
          kind: 'steel', blade: '#eef6ff', bladeHi: '#ffffff', bladeSh: '#8fb2d2',
          edge: '#ffffff', guard: '#c9a24a', guardHi: '#f0d88a', grip: '#4a2f1a', gripHi: '#6f4a2a',
          len: 20, glow: 'rgba(160,210,255,0.25)'
        };
      case 'flame_sword':
        return {
          kind: 'flame', blade: '#ffd9a0', bladeHi: '#fff3c0', bladeSh: '#e0662e',
          edge: '#ff7a2a', guard: '#7a2a1a', guardHi: '#c25a2e', grip: '#3a1a12', gripHi: '#5a2a1c',
          len: 25, glow: 'rgba(255,140,50,0.42)'
        };
      case 'pearl_sword':
        return {
          kind: 'pearl', blade: '#f6ffff', bladeHi: '#ffffff', bladeSh: '#a6d8ea',
          edge: '#e0fcff', guard: '#c9a24a', guardHi: '#ffe9a8', grip: '#2f5f6a', gripHi: '#5aa0ae',
          len: 22, glow: 'rgba(150,240,255,0.4)'
        };
      case 'starlight_sword':
        return {
          kind: 'star', blade: '#dfe8ff', bladeHi: '#ffffff', bladeSh: '#8fa4e0',
          edge: '#f4f8ff', guard: '#6f7ac8', guardHi: '#c8d4ff', grip: '#2b2f5a', gripHi: '#4a5290',
          len: 27, glow: 'rgba(170,190,255,0.5)'
        };
      default:
        return {
          kind: 'steel', blade: '#dcebf9', bladeHi: '#ffffff', bladeSh: '#94b8da',
          edge: '#ffffff', guard: '#c9a24a', guardHi: '#e8c877', grip: '#6b3b1f', gripHi: '#8a5230',
          len: 17, glow: null
        };
    }
  },

  /* 하위 호환: 손 위치에서 무기를 그린다 */
  drawWeapon(ctx, wst, hx, hy, theta, t, scale) {
    const S = sdNew(160, 160);
    sd_weapon(S, (scale || 1) > 1.05 ? 'flame_sword' : 'steel_sword', 80, 80, theta, t, 0);
    S.outline(SDC.dark, 1, 1);
    ctx.save();
    ctx.translate(hx - 80, hy - 80);
    S.blit(ctx, 0, 0);
    ctx.restore();
  },

  /* 하위 호환: 모자 */
  drawHat(ctx, id, P, t) {
    const S = sdNew(120, 96);
    sd_hat(S, id, { x: 60, y: 34 }, t);
    S.outline(SDC.dark, 1, 1);
    ctx.save();
    S.blit(ctx, 0, 0);
    ctx.restore();
  },

  /* 플레이어 상태와 진행도를 5열 스프라이트 시트 프레임으로 바꾼다 */
  playerSheetFrame(p, t) {
    if (!p || p.climbing) return null;

    let row = 0;
    let frame = 0;
    if (p.attackTimer > 0) {
      const duration = p.attackKind === 'skill' ? 0.34 : (p.attackStep === 3 ? 0.30 : 0.24);
      const progress = Math.max(0, Math.min(1, 1 - p.attackTimer / duration));
      row = 3;
      frame = Math.min(4, Math.floor(progress * 5));
    } else if (!p.onGround) {
      /* 점프: 1=상승, 2=정점, 3=하강, 4=급강하 (0=도약 웅크리기, 착지 연출용 예약) */
      const vy = p.vy || 0;
      row = 2;
      if (vy < -200) frame = 1;
      else if (vy <= 120) frame = 2;
      else if (vy <= 560) frame = 3;
      else frame = 4;
    } else if (Math.abs(p.vx || 0) > 24) {
      const cycle = ((p.walkPhase || 0) * 3.2 / (Math.PI * 2)) * 5;
      row = 1;
      frame = ((Math.floor(cycle) % 5) + 5) % 5;
    } else {
      row = 0;
      frame = ((Math.floor((t || 0) * 7) % 5) + 5) % 5;
    }

    return {
      row,
      frame,
      sx: frame * PLAYER_SHEET_FRAME_WIDTH,
      sy: row * PLAYER_SHEET_FRAME_HEIGHT,
      sw: PLAYER_SHEET_FRAME_WIDTH,
      sh: PLAYER_SHEET_FRAME_HEIGHT
    };
  },

  /* ============================================================
     플레이어 — 라테일풍 스프라이트와 절차적 도트 폴백
     ============================================================ */
  drawPlayer(ctx, sx, sy, p, t) {
    ctx.save();
    ctx.translate(Math.round(sx), Math.round(sy));
    if (p.dead) {
      ctx.globalAlpha = 0.4;
      ctx.rotate(0.45);
    }
    if (p.invuln > 0 && !(p.dodgeGlow > 0)) ctx.globalAlpha *= 0.55 + 0.25 * Math.abs(Math.sin(t * 34));
    ctx.scale(p.facing, 1);

    /* v37 — 등반 중에는 전용 뒷모습 시트로 그린다 (없으면 기존 절차적 등반) */
    if (p.climbing) {
      const climbImage = ClimbSheet.readyImage(p.job);
      if (climbImage) {
        this.drawClimbSheet(ctx, climbImage, this.climbFrame(p), p);
        ctx.restore();
        return;
      }
    }

    const sheetFrame = this.playerSheetFrame(p, t);
    const jobSheet = PlayerSheet.forJob(p && p.job);
    let sheetId = jobSheet;
    let playerSheetImage = sheetFrame ? PlayerSheet.readyImage(jobSheet) : null;
    if (!playerSheetImage && sheetFrame && jobSheet !== 'default') {
      sheetId = 'default';
      playerSheetImage = PlayerSheet.readyImage('default');
    }

    /* 시트가 준비되면 절차적 스프라이트는 만들지 않는다 (매 프레임 비용 절감) */
    if (playerSheetImage) {
      this.drawPlayerSheet(ctx, playerSheetImage, sheetFrame, p, t, sheetId);
      ctx.restore();
      return;
    }

    ctx.translate(-SD_ANCHOR_X, -SD_ANCHOR_Y);

    const S = sd_player(p, t);
    const m = S.meta;

    // 스윙 잔상 (몸 뒤)
    if (m.attacking && m.trailCol) {
      if (m.step === 3) this.thrustTrail(ctx, m.handX, m.handY, m.eased, m.pr);
      else this.slashTrail(ctx, m.shX + 2, m.shY + 4, m.trailR, m.trailA0, m.trailA1, m.trailCol, m.trailW, m.pr);
    }

    S.outline(SDC.dark, 1, 1);
    S.blit(ctx, 0, 0);

    // 강화 +5 이상 무기 광채
    const wstId = p.equip && p.equip.weapon;
    const enhLv = (p.enhLevel && wstId) ? p.enhLevel(wstId) : 0;
    if (enhLv >= 5 && wstId) {
      const ang = m.armAng + Math.PI / 2;
      const ux = Math.cos(ang), uy = Math.sin(ang);
      const vx = Math.sin(ang), vy = -Math.cos(ang);
      const L = (this.weaponStyle(wstId).len || 20) * 1.45;
      const mx = m.handX + vx * L * 0.55;
      const my = m.handY + vy * L * 0.55;
      this.weaponGlow(ctx, mx, my, enhLv, t);
    }

    ctx.restore();
  },

  /* 등반 프레임 — 올라갈 때 walkPhase가 쌓이므로 손·발 교대가 자연스럽게 반복된다 */
  climbFrame(p) {
    if (!p) return 0;
    const phase = p.walkPhase || 0;
    return ((Math.floor(phase / (Math.PI / 2)) % 4) + 4) % 4;
  },

  /* 등반 전용 시트 렌더러 — 발밑(anchorY) 기준, 0.5배 */
  drawClimbSheet(ctx, image, frame, p) {
    const cfg = CLIMB_SHEET_CONFIG[PlayerSheet.forJob(p && p.job)];
    if (!cfg || !image) return false;
    ctx.save();
    ctx.scale(PLAYER_SHEET_SCALE, PLAYER_SHEET_SCALE);
    ctx.translate(-cfg.anchorX, -cfg.anchorY);
    ctx.drawImage(
      image,
      frame * cfg.cellW, 0, cfg.cellW, cfg.cellH,
      0, 0, cfg.cellW, cfg.cellH
    );
    ctx.restore();
    /* 등반 중에는 무기 광채·공격 잔상을 그리지 않는다 (두 손이 로프를 잡고 있다) */
    return true;
  },

  /* ============================================================
     플레이어 시트 렌더러 — 발밑을 원점으로 셀을 그대로 그린다
     ============================================================ */
  drawPlayerSheet(ctx, image, frame, p, t, sheetJob) {
    const sheetId = PlayerSheet.forJob(sheetJob || (p && p.job));
    const cfg = PLAYER_SHEET_CONFIG[sheetId];
    ctx.save();
    ctx.scale(PLAYER_SHEET_SCALE, PLAYER_SHEET_SCALE);
    ctx.translate(-cfg.anchorX, -cfg.anchorY);
    ctx.drawImage(
      image,
      frame.frame * cfg.cellW, frame.row * cfg.cellH, cfg.cellW, cfg.cellH,
      0, 0, cfg.cellW, cfg.cellH
    );
    ctx.restore();

    // 강화 +5 이상 무기 광채 — 시트 프레임의 무기 위치에 맞춰 준다
    const wstId = p.equip && p.equip.weapon;
    const enhLv = (p.enhLevel && wstId) ? p.enhLevel(wstId) : 0;
    if (enhLv >= 5 && wstId) {
      const aura = this.playerAura(sheetId, frame.row, frame.frame);
      if (aura) {
        const tip = aura.pt;
        this.weaponGlow(ctx, tip[0] * PLAYER_SHEET_SCALE, tip[1] * PLAYER_SHEET_SCALE, enhLv, t, aura.tint, aura.radius);
      }
    }
  },

  /* 시트 프레임의 무기 오라 기준점 — 없으면 null (기본 시트는 검날 표 사용) */
  playerAura(sheetId, row, frame) {
    if (sheetId === 'default') {
      const blade = (PLAYER_SHEET_BLADE[row] || [])[frame] || [0, -60];
      return { pt: blade, tint: null, radius: 0 };
    }
    const cfg = PLAYER_SHEET_AURA[sheetId];
    if (!cfg) return null;
    const pt = (cfg.rows[row] || [])[frame] || cfg.rows[0][0];
    return { pt, tint: cfg.tint, radius: sheetId === 'mage' ? 17 : 19 };
  },

  /* 강화 단계별 무기 광채 — tint로 직업별(활·스태프) 색을 바꾼다 */
  weaponGlow(ctx, mx, my, enhLv, t, tint, radius) {
    const rr = radius || (enhLv >= 7 ? 26 : 20);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(mx, my, 1, mx, my, rr);
    const core = tint ? tint[0] : (enhLv >= 7 ? 'rgba(255,244,190,0.5)' : 'rgba(190,220,255,0.42)');
    const mid = tint ? tint[1] : (enhLv >= 7 ? 'rgba(255,216,120,0.16)' : 'rgba(150,190,255,0.13)');
    const edge = tint ? tint[2] : 'rgba(255,255,255,0)';
    gr.addColorStop(0, core);
    gr.addColorStop(0.5, mid);
    gr.addColorStop(1, edge);
    ctx.globalAlpha = 0.6 + 0.3 * Math.sin(t * 4.2);
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(mx, my, rr, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },

  /* 찌르기 잔상 — 앞으로 뻗는 수평 검기 */
  thrustTrail(ctx, hx, hy, eased, pr) {
    const len = 34 + eased * 52;
    const a = 0.45 + 0.55 * eased;
    ctx.save();
    // 잔상 띠
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = a * (0.42 - i * 0.1);
      ctx.fillStyle = i === 0 ? '#ffcf7a' : '#ff9a5a';
      ctx.fillRect(hx - len * 0.45, hy - 11 + i * 3.6, len, 22 - i * 6.5);
    }
    // 밝은 심
    ctx.globalAlpha = a * 0.95;
    ctx.fillStyle = '#fff8e0';
    ctx.fillRect(hx - len * 0.5, hy - 2, len * 0.94, 4.2);
    // 끝 섬광
    ctx.globalAlpha = Math.min(1, a * 1.1);
    pxRect(ctx, hx + len * 0.4, hy - 7, 7, 14, '#ffffff');
    pxRect(ctx, hx + len * 0.4 - 4, hy - 2.5, 15, 5, '#fff3c0');
    // 속도선
    ctx.globalAlpha = a * 0.5;
    ctx.strokeStyle = '#ffe0a0';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(hx - len * 0.2 - i * 12, hy - 15 + i * 15);
      ctx.lineTo(hx + len * 0.32 - i * 12, hy - 15 + i * 15);
      ctx.stroke();
    }
    ctx.restore();
  },

  /* 휘두른 궤적 아크 (테이퍼드 초승달) */
  slashTrail(ctx, cx, cy, r, a0, a1, cols, width, pr) {
    const ccw = a1 < a0;
    const n = 14;
    ctx.save();
    ctx.lineCap = 'round';
    // 뒤쪽 어두운 받침 → 밝은 배경에서도 검기가 또렷하게
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n;
      const aa = a0 + (a1 - a0) * t0;
      const ab = a0 + (a1 - a0) * (t1 + 0.03);
      const taper = Math.pow((t0 + t1) / 2, 0.8);
      ctx.globalAlpha = 0.12 * Math.min(1, taper * 2);
      ctx.strokeStyle = 'rgba(40,26,12,0.85)';
      ctx.lineWidth = Math.max(1, width * 1.45 * (0.2 + taper));
      ctx.beginPath();
      ctx.arc(cx, cy, r, aa, ab, ccw);
      ctx.stroke();
    }
    // 바깥 광 → 중간 → 밝은 심 (넓을수록 흐리게)
    for (let layer = 0; layer < 3; layer++) {
      const col = cols[2 - layer];
      const lw = width * (1.5 - layer * 0.42);
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n;
        const aa = a0 + (a1 - a0) * t0;
        const ab = a0 + (a1 - a0) * (t1 + 0.03);
        const taper = Math.pow((t0 + t1) / 2, 0.8);
        ctx.globalAlpha = (0.34 + layer * 0.3) * Math.min(1, taper * 1.9);
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(0.8, lw * (0.25 + taper * 0.9));
        ctx.beginPath();
        ctx.arc(cx, cy, r - layer * 2.2, aa, ab, ccw);
        ctx.stroke();
      }
    }
    // 날 끝 섬광
    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.2, width * 0.34);
    ctx.beginPath();
    ctx.arc(cx, cy, r + 1, a1 - (ccw ? -0.15 : 0.15), a1, ccw);
    ctx.stroke();
    ctx.restore();
  },

  /* ============================================================
     몬스터
     ============================================================ */
  /** 화면에 실제로 그려지는 몬스터 크기(px) — 테스트·검수용 */
  monsterDrawSize(type) {
    const cfg = MOB_SHEET_CONFIG[type];
    if (!cfg) return { w: 0, h: 0, scale: 1 };
    const k = cfg.scale || 1;
    return { w: cfg.cellW * 0.5 * k, h: cfg.cellH * 0.5 * k, scale: k };
  },

  /* 격노·진정 색조는 시트 사본(오프스크린)에만 입혀 배경·지형이 물들지 않게 한다. */
  mobTintedImage(type, frame, tint) {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const cache = this._mobTint || (this._mobTint = {});
    const key = type + '|' + frame + '|' + tint;
    if (cache[key]) return cache[key];
    const cfg = MOB_SHEET_CONFIG[type];
    const img = MobSheet.images[type];
    if (!cfg || !img || !img.complete) return null;
    try {
      const cv = document.createElement('canvas');
      cv.width = cfg.cellW;
      cv.height = cfg.cellH;
      const g = cv.getContext('2d');
      if (!g) return null;
      g.drawImage(img, frame * cfg.cellW, 0, cfg.cellW, cfg.cellH, 0, 0, cfg.cellW, cfg.cellH);
      g.globalCompositeOperation = 'source-atop';
      g.globalAlpha = tint === 'calm' ? 0.3 : 0.22;
      g.fillStyle = tint === 'calm' ? '#58f0de' : '#ff4638';
      g.fillRect(0, 0, cfg.cellW, cfg.cellH);
      cache[key] = cv;
      return cv;
    } catch (e) {
      return null;
    }
  },

  drawMonsterSheet(ctx, m, t, camX, image) {
    const cfg = MOB_SHEET_CONFIG[m.type];
    if (!cfg || !image) return false;

    const calm = !!(m.state === 'calm' || m.calmReady || m.calmed);
    const frame = calm ? 0 : Math.floor(Math.max(0, m.anim || 0) * 7) % 4;
    const sx = frame * cfg.cellW;
    /* 보스는 scale 배로 그린다 — 발밑 기준점(anchor)도 같이 키워 땅에 붙게 한다 */
    const k = cfg.scale || 1;
    const dx = Math.round(-cfg.anchorX * 0.5 * k);
    const dy = Math.round(-cfg.anchorY * 0.5 * k);
    const dw = cfg.cellW * 0.5 * k;
    const dh = cfg.cellH * 0.5 * k;
    const tint = m.isBoss ? (calm ? 'calm' : (m.rage ? 'rage' : null)) : null;
    const tinted = tint ? this.mobTintedImage(m.type, frame, tint) : null;

    ctx.save();
    ctx.translate(Math.round(m.x - (camX || 0)), Math.round(m.y));
    /* v40 — 엘리트는 체격 1.15배 */
    if (m.elite) ctx.scale(MONSTER_ELITE.scale, MONSTER_ELITE.scale);

    if (m.state === 'dead') {
      const k = clamp(m.deadTimer / 0.5, 0, 1);
      ctx.globalAlpha *= 1 - k;
      ctx.scale(1 + k * 0.45, Math.max(0.04, 1 - k));
    }
    if (m.state === 'hurt' && Math.floor(t * 20) % 2 === 0) ctx.globalAlpha *= 0.78;
    ctx.scale(m.facing || 1, 1);

    /* 시트의 네 번째 프레임에 더해 착지 순간만 가볍게 눌러 준다. */
    const land = clamp(m.landK || 0, 0, 1);
    if (land > 0) ctx.scale(1 + land * 0.06, 1 - land * 0.1);

    /* 격노와 진정의 기운은 몸 뒤 광채로 표현한다(시트 사본의 색조는 따로 입힌다). */
    if (tint) {
      ctx.save();
      ctx.globalAlpha *= calm
        ? 0.2 + 0.08 * Math.sin(t * 3.4)
        : 0.17 + 0.1 * Math.sin(t * 8);
      ctx.fillStyle = calm ? 'rgba(72,235,218,0.46)' : 'rgba(255,66,52,0.5)';
      ctx.beginPath();
      ctx.ellipse(0, dy + dh * 0.55, dw * 0.62, dh * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (tinted) {
      ctx.drawImage(tinted, 0, 0, cfg.cellW, cfg.cellH, dx, dy, dw, dh);
    } else {
      ctx.drawImage(image, sx, 0, cfg.cellW, cfg.cellH, dx, dy, dw, dh);
    }

    ctx.restore();
    return true;
  },

  drawMonster(ctx, m, t, camX) {
    const image = MobSheet.readyImage(m.type);
    if (image && this.drawMonsterSheet(ctx, m, t, camX, image)) return;

    ctx.save();
    ctx.translate(Math.round(m.x - (camX || 0)), Math.round(m.y));
    /* v40 — 엘리트는 체격 1.15배 */
    if (m.elite) ctx.scale(MONSTER_ELITE.scale, MONSTER_ELITE.scale);

    if (m.state === 'dead') {
      const k = clamp(m.deadTimer / 0.5, 0, 1);
      ctx.globalAlpha = 1 - k;
      ctx.scale(1 + k * 0.45, Math.max(0.04, 1 - k));
    }
    if (m.state === 'hurt' && Math.floor(t * 20) % 2 === 0) {
      ctx.globalAlpha *= 0.78;
    }
    /* 시트가 없을 때의 절차적 폴백도 보스는 같은 배율로 키운다 */
    const fallbackScale = (MOB_SHEET_CONFIG[m.type] && MOB_SHEET_CONFIG[m.type].scale) || 1;
    if (fallbackScale !== 1) ctx.scale(fallbackScale, fallbackScale);
    ctx.scale(m.facing, 1);

    if (m.type === 'slime') this.slime(ctx, m, t);
    else if (m.type === 'mushroom') this.mushroom(ctx, m, t);
    else if (m.type === 'boss') this.kingSlime(ctx, m, t);
    else if (m.type === 'star_sprite') this.starSprite(ctx, m, t);
    else if (m.type === 'crystal_golem') this.crystalGolem(ctx, m, t);
    else if (m.type === 'boss2') this.starGuardian(ctx, m, t);
    else if (m.type === 'mist_crab') this.mistCrab(ctx, m, t);
    else if (m.type === 'wraith_sailor') this.wraithSailor(ctx, m, t);
    else if (m.type === 'boss3') this.ghostCaptain(ctx, m, t);
    else if (m.type === 'cloud_spirit') this.cloudSpirit(ctx, m, t);
    else if (m.type === 'sky_knight') this.skyKnight(ctx, m, t);
    else if (m.type === 'clock_doll') this.clockDoll(ctx, m, t);
    else if (m.type === 'clock_guard') this.clockGuard(ctx, m, t);
    else if (m.type === 'boss4') this.chronosGuardian(ctx, m, t);
    else this.pig(ctx, m, t);

    ctx.restore();
  },

  /* ---------- 3차: 구름 길 · 시계탑 몬스터 (시트 미로드 시 폴백) ---------- */
  cloudSpirit(ctx, m, t) {
    const bob = Math.sin(t * 2.4 + m.id) * 2.4;
    ctx.save();
    ctx.globalAlpha *= 0.95;
    ctx.fillStyle = '#e8f8ff';
    [[-11, 0, 10], [11, 0, 10], [0, -6, 12], [-5, 4, 9], [6, 4, 9]].forEach(([x, y, r]) => {
      ctx.beginPath(); ctx.arc(x * PU, (y * PU) - 12 * PU + bob, r * PU, 0, Math.PI * 2); ctx.fill();
    });
    pxRect(ctx, -13 * PU, -2 * PU + bob, 26 * PU, 4 * PU, '#c8ecff');
    pxRect(ctx, -6 * PU, -13 * PU + bob, 3 * PU, 4 * PU, '#3a4a6a');
    pxRect(ctx, 4 * PU, -13 * PU + bob, 3 * PU, 4 * PU, '#3a4a6a');
    pxRect(ctx, -2 * PU, -7 * PU + bob, 5 * PU, 2 * PU, '#a06a7a');
    pxRect(ctx, -19 * PU, -14 * PU + bob, 6 * PU, 4 * PU, '#b8e0a8');
    pxRect(ctx, 13 * PU, -14 * PU + bob, 6 * PU, 4 * PU, '#b8e0a8');
    ctx.restore();
  },

  skyKnight(ctx, m, t) {
    const step = Math.sin(t * 6 + m.id) * 1.2;
    pxRect(ctx, -7 * PU, -14 * PU, 14 * PU, 12 * PU, '#7fb4e8');
    pxRect(ctx, -6 * PU, -14 * PU, 12 * PU, 3 * PU, '#bfe0ff');
    pxRect(ctx, -5 * PU, -26 * PU, 10 * PU, 10 * PU, '#a8d4f8');
    pxRect(ctx, -4 * PU, -22 * PU, 8 * PU, 3 * PU, '#3a4a6a');
    pxRect(ctx, -2 * PU, -33 * PU, 4 * PU, 8 * PU, '#ffffff');
    pxRect(ctx, -3 * PU, -2 * PU + step, 3 * PU, 3 * PU, '#5a7aa8');
    pxRect(ctx, 1 * PU, -2 * PU - step, 3 * PU, 3 * PU, '#5a7aa8');
    pxRect(ctx, 8 * PU, -22 * PU, 2 * PU, 18 * PU, '#d8e8f8');
    ctx.fillStyle = '#a8d4f8'; ctx.beginPath(); ctx.arc(-9 * PU, -18 * PU, 5 * PU, 0, Math.PI * 2); ctx.fill();
    pxRect(ctx, -11 * PU, -19 * PU, 4 * PU, 3 * PU, '#ffffff');
  },

  clockDoll(ctx, m, t) {
    const tick = Math.sin(t * 5 + m.id) * 1.4;
    pxRect(ctx, -6 * PU, -20 * PU, 12 * PU, 12 * PU, '#a8323a');
    pxRect(ctx, -8 * PU, -10 * PU, 16 * PU, 5 * PU, '#c44850');
    pxRect(ctx, -5 * PU, -30 * PU, 10 * PU, 10 * PU, '#f4e0c8');
    pxRect(ctx, -6 * PU, -32 * PU, 12 * PU, 4 * PU, '#e8c46a');
    pxRect(ctx, -4 * PU, -26 * PU, 3 * PU, 3 * PU, '#8a2a3a');
    pxRect(ctx, 2 * PU, -26 * PU, 3 * PU, 3 * PU, '#8a2a3a');
    pxRect(ctx, -2 * PU, -2 * PU + tick, 3 * PU, 3 * PU, '#7a2a2a');
    pxRect(ctx, 1 * PU, -2 * PU - tick, 3 * PU, 3 * PU, '#7a2a2a');
    ctx.strokeStyle = '#d8b04a'; ctx.lineWidth = 2 * PU;
    ctx.beginPath(); ctx.arc(-9 * PU, -18 * PU, 4 * PU, 0, Math.PI * 2); ctx.stroke();
    pxRect(ctx, -14 * PU, -19 * PU, 5 * PU, 2 * PU, '#d8b04a');
  },

  clockGuard(ctx, m, t) {
    const step = Math.sin(t * 4 + m.id) * 1;
    pxRect(ctx, -10 * PU, -22 * PU, 20 * PU, 18 * PU, '#4a4a52');
    pxRect(ctx, -8 * PU, -22 * PU, 16 * PU, 4 * PU, '#8a7a4a');
    pxRect(ctx, -7 * PU, -34 * PU, 14 * PU, 12 * PU, '#5a5a62');
    pxRect(ctx, -5 * PU, -30 * PU, 10 * PU, 2 * PU, '#ffb84a');
    pxRect(ctx, -8 * PU, -4 * PU + step, 5 * PU, 4 * PU, '#3a3a42');
    pxRect(ctx, 3 * PU, -4 * PU - step, 5 * PU, 4 * PU, '#3a3a42');
    ctx.fillStyle = '#8a7a4a'; ctx.beginPath(); ctx.arc(-11 * PU, -20 * PU, 5 * PU, 0, Math.PI * 2); ctx.fill();
    pxRect(ctx, 12 * PU, -36 * PU, 2.5 * PU, 36 * PU, '#6a6a72');
    pxRect(ctx, 9 * PU, -38 * PU, 8 * PU, 5 * PU, '#b8b8c0');
  },

  chronosGuardian(ctx, m, t) {
    const float = Math.sin(t * 1.6 + m.id) * 2.5;
    const robe = -46 * PU + float;
    ctx.save();
    ctx.fillStyle = '#f4f0e4';
    ctx.beginPath(); ctx.moveTo(0, robe - 44 * PU); ctx.lineTo(20 * PU, robe + 40 * PU); ctx.lineTo(-20 * PU, robe + 40 * PU); ctx.closePath(); ctx.fill();
    pxRect(ctx, -10 * PU, robe - 18 * PU, 20 * PU, 22 * PU, '#fffaf0');
    ctx.fillStyle = '#e8c46a';
    ctx.beginPath(); ctx.moveTo(-14 * PU, robe - 2 * PU); ctx.lineTo(0, robe - 12 * PU); ctx.lineTo(14 * PU, robe - 2 * PU); ctx.lineTo(0, robe + 6 * PU); ctx.closePath(); ctx.fill();
    pxRect(ctx, -6 * PU, robe - 46 * PU, 12 * PU, 12 * PU, '#f8f0e0');
    pxRect(ctx, -7 * PU, robe - 52 * PU, 14 * PU, 5 * PU, '#e8e0d0');
    pxRect(ctx, -4 * PU, robe - 42 * PU, 2.5 * PU, 3 * PU, '#4a6aa8');
    pxRect(ctx, 2 * PU, robe - 42 * PU, 2.5 * PU, 3 * PU, '#4a6aa8');
    ctx.strokeStyle = 'rgba(255,230,160,0.9)'; ctx.lineWidth = 2 * PU;
    ctx.beginPath(); ctx.arc(0, robe - 46 * PU, 20 * PU, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, robe - 46 * PU, 25 * PU, 0.6, 2.4); ctx.stroke();
    pxRect(ctx, 18 * PU, robe - 30 * PU, 2.5 * PU, 54 * PU, '#c8a45a');
    pxRect(ctx, 15 * PU, robe - 34 * PU, 9 * PU, 8 * PU, '#ffe6a0');
    ctx.restore();
  },

  mistCrab(ctx, m, t) {
    const walk = Math.sin(t * 9 + m.id) * 1.4;
    const bob = Math.abs(walk) * 0.7;
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const side = i < 3 ? -1 : 1;
      const row = i % 3;
      const lx = side * (7 + row * 3);
      const ly = (11 - Math.abs(walk) * (row % 2 ? 1 : 0.5)) * PU;
      pxRect(ctx, lx * PU, ly, 2.2 * PU, 4.8 * PU, '#805b55');
      pxRect(ctx, (lx + side * (row % 2 ? 2 : -1)) * PU, (ly / PU + 3) * PU, 2.8 * PU, 1.4 * PU, '#b07d6c');
    }
    pxRect(ctx, -11 * PU, 4 * PU - bob, 22 * PU, 10 * PU, '#9e5f58');
    pxRect(ctx, -9 * PU, 5 * PU - bob, 18 * PU, 7 * PU, '#d17d6c');
    pxRect(ctx, -8 * PU, 5 * PU - bob, 4 * PU, 5 * PU, 'rgba(255,205,185,0.48)');
    /* 젖은 조가비 */
    ctx.fillStyle = '#5d7779'; ctx.beginPath(); ctx.ellipse(0, -2 * PU - bob, 10 * PU, 8 * PU, -0.08, Math.PI, Math.PI * 2); ctx.fill();
    pxRect(ctx, -9 * PU, -3 * PU - bob, 18 * PU, 3 * PU, '#739697');
    pxRect(ctx, -6 * PU, -8 * PU - bob, 2 * PU, 5 * PU, '#a8cfca');
    pxRect(ctx, 1 * PU, -9 * PU - bob, 2 * PU, 6 * PU, '#a8cfca');
    pxRect(ctx, -6 * PU, -11 * PU - bob, 3 * PU, 2 * PU, '#d6ebe0');
    pxRect(ctx, 2 * PU, -12 * PU - bob, 3 * PU, 2 * PU, '#d6ebe0');
    /* 눈과 집게 */
    pxRect(ctx, -7 * PU, -1 * PU - bob, 2 * PU, 2 * PU, '#152c37');
    pxRect(ctx, 3 * PU, -1 * PU - bob, 2 * PU, 2 * PU, '#152c37');
    pxRect(ctx, -15 * PU, 2 * PU, 5 * PU, 3 * PU, '#d78e78');
    pxRect(ctx, 10 * PU, 2 * PU, 5 * PU, 3 * PU, '#d78e78');
    ctx.restore();
  },

  wraithSailor(ctx, m, t) {
    const drift = Math.sin(t * 2.4 + m.id) * 2;
    ctx.save(); ctx.globalAlpha *= 0.88;
    ctx.fillStyle = 'rgba(151,190,215,0.22)'; ctx.beginPath(); ctx.ellipse(0, -19 * PU, 18 * PU, 24 * PU, 0, 0, Math.PI * 2); ctx.fill();
    pxRect(ctx, -9 * PU, -27 * PU + drift, 18 * PU, 17 * PU, '#6d91a4');
    pxRect(ctx, -12 * PU, -13 * PU + drift, 24 * PU, 10 * PU, '#587888');
    ctx.fillStyle = '#435f71'; ctx.beginPath(); ctx.moveTo(-12 * PU, -4 * PU + drift); ctx.lineTo(-8 * PU, 7 * PU); ctx.lineTo(-3 * PU, 1 * PU); ctx.lineTo(2 * PU, 9 * PU); ctx.lineTo(8 * PU, 0); ctx.lineTo(12 * PU, 5 * PU); ctx.lineTo(10 * PU, -7 * PU + drift); ctx.closePath(); ctx.fill();
    /* 선원 모자 */
    pxRect(ctx, -11 * PU, -31 * PU + drift, 22 * PU, 4 * PU, '#263c4e');
    pxRect(ctx, -7 * PU, -37 * PU + drift, 14 * PU, 7 * PU, '#344f62');
    pxRect(ctx, -2 * PU, -35 * PU + drift, 4 * PU, 3 * PU, '#d0bd83');
    /* 빛나는 눈 */
    pxRect(ctx, -6 * PU, -22 * PU + drift, 4 * PU, 2 * PU, '#b8eaff');
    pxRect(ctx, 3 * PU, -22 * PU + drift, 4 * PU, 2 * PU, '#b8eaff');
    ctx.globalAlpha *= 0.7;
    ctx.strokeStyle = '#a9caff'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(10 * PU, -12 * PU); ctx.lineTo(15 * PU, -2 * PU); ctx.stroke();
    pxRect(ctx, 13 * PU, -4 * PU, 5 * PU, 3 * PU, '#b8c7d0');
    ctx.restore();
  },

  ghostCaptain(ctx, m, t) {
    const calm = m.state === 'calm' || m.calmed;
    const bob = m.onGround ? Math.sin(t * 2 + m.id) * 0.7 : 0;
    const coat = calm ? '#527b87' : (m.rage ? '#623f55' : '#394d61');
    const glow = calm ? '#8fe3dc' : '#a9caff';
    const baseAlpha = ctx.globalAlpha;
    ctx.save();
    ctx.globalAlpha = baseAlpha * 0.22;
    ctx.fillStyle = glow; ctx.beginPath(); ctx.ellipse(0, -31 * PU, 27 * PU, 38 * PU, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = baseAlpha;
    /* 외투와 갈라진 꼬리 */
    pxRect(ctx, -15 * PU, -52 * PU + bob, 30 * PU, 38 * PU, coat);
    pxRect(ctx, -21 * PU, -37 * PU + bob, 42 * PU, 19 * PU, coat);
    ctx.fillStyle = coat; ctx.beginPath(); ctx.moveTo(-21 * PU, -20 * PU + bob); ctx.lineTo(-16 * PU, 3 * PU); ctx.lineTo(-7 * PU, -7 * PU); ctx.lineTo(0, 5 * PU); ctx.lineTo(7 * PU, -7 * PU); ctx.lineTo(16 * PU, 3 * PU); ctx.lineTo(21 * PU, -20 * PU + bob); ctx.closePath(); ctx.fill();
    pxRect(ctx, -12 * PU, -50 * PU + bob, 24 * PU, 3 * PU, '#9eb6bc');
    pxRect(ctx, -10 * PU, -32 * PU + bob, 20 * PU, 4 * PU, '#c4ad72');
    pxRect(ctx, -2 * PU, -31 * PU + bob, 4 * PU, 5 * PU, '#f2dda0');
    /* 얼굴, 수염, 눈 */
    pxRect(ctx, -11 * PU, -67 * PU + bob, 22 * PU, 20 * PU, '#a9c0c0');
    pxRect(ctx, -8 * PU, -65 * PU + bob, 16 * PU, 5 * PU, '#d3d9c9');
    pxRect(ctx, -7 * PU, -58 * PU + bob, 4 * PU, 3 * PU, calm ? '#76d7d4' : '#d9efff');
    pxRect(ctx, 3 * PU, -58 * PU + bob, 4 * PU, 3 * PU, calm ? '#76d7d4' : '#d9efff');
    pxRect(ctx, -7 * PU, -49 * PU + bob, 14 * PU, 6 * PU, '#879b9a');
    pxRect(ctx, -5 * PU, -45 * PU + bob, 10 * PU, 4 * PU, '#c0cfbf');
    /* 넓은 선장 모자 */
    pxRect(ctx, -22 * PU, -73 * PU + bob, 44 * PU, 5 * PU, '#242d3b');
    pxRect(ctx, -13 * PU, -85 * PU + bob, 26 * PU, 13 * PU, '#344457');
    pxRect(ctx, -10 * PU, -77 * PU + bob, 20 * PU, 3 * PU, '#bda76e');
    pxRect(ctx, -2 * PU, -82 * PU + bob, 4 * PU, 4 * PU, '#e9d79c');
    /* 선장의 푸른 등불 */
    ctx.globalAlpha = baseAlpha * (0.3 + 0.15 * Math.sin(t * 3));
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(-25 * PU, -20 * PU, 13 * PU, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = baseAlpha;
    pxRect(ctx, -28 * PU, -25 * PU, 6 * PU, 10 * PU, '#87d6e0');
    pxRect(ctx, -26 * PU, -28 * PU, 2 * PU, 3 * PU, '#d5f6f2');
    /* 닻 모양 장식 */
    ctx.strokeStyle = '#b7c4c5'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(20 * PU, -26 * PU); ctx.lineTo(20 * PU, -7 * PU); ctx.moveTo(14 * PU, -15 * PU); ctx.quadraticCurveTo(20 * PU, -6 * PU, 26 * PU, -15 * PU); ctx.stroke();
    ctx.restore();
  },

  /* ---------------- 초록 슬라임 ---------------- */
  slime(ctx, m, t) {
    const air = !m.onGround;
    const rise = air ? clamp(-m.vy / 620, 0, 1) : 0;
    const fall = air ? clamp(m.vy / 900, 0, 1) : 0;
    const land = m.landK || 0;
    // 스트레치(위로) / 스쿼시(착지)
    const sy = 1 + rise * 0.22 - fall * 0.10 - land * 0.27;
    const sx = 1 / sy;

    // 착지 먼지
    if (land > 0.6) {
      ctx.save();
      ctx.globalAlpha = (land - 0.6) * 0.9;
      for (let i = 0; i < 4; i++) {
        const d = i < 2 ? -1 : 1;
        pxRect(ctx, d * (10 + (1 - land) * 26), -2, 5, 3, 'rgba(220,215,180,0.7)');
      }
      ctx.restore();
    }

    ctx.save();
    ctx.scale(sx, sy);
    const W = 13;
    ctx.translate(-W / 2 * PU, -9 * PU);

    // 몸통 행
    const rows = [
      [4.5, 8.5], [2.8, 10.2], [1.6, 11.4], [1.0, 12.0], [0.8, 12.2],
      [0.8, 12.2], [1.0, 12.0], [1.6, 11.4], [2.6, 10.4], [4.0, 9.0]
    ];
    const wob = Math.sin(t * 3.2) * 0.22;
    // 외곽선
    for (let i = 0; i < rows.length; i++) {
      const [a, b] = rows[i];
      const w = (b - a + 1.4 + wob) * PU;
      pxRect(ctx, (a - 0.7) * PU, (i - 0.7) * PU, w, PU * 1.3, '#123f1e');
    }
    // 몸통
    for (let i = 0; i < rows.length; i++) {
      const [a, b] = rows[i];
      const y = (i + 0.15) * PU;
      const w = (b - a + wob) * PU;
      const c = i < 2 ? '#7fd96c' : i > 7 ? '#3f9448' : '#54c25f';
      pxRect(ctx, a * PU, y, w, PU * 0.92, c);
    }
    // 상단 하이라이트
    pxRect(ctx, 2.4 * PU, 1.2 * PU, 3.6 * PU, 1.0 * PU, '#b6f79c');
    pxRect(ctx, 1.6 * PU, 2.4 * PU, 2.0 * PU, 1.0 * PU, '#96eb80');
    // 젤리 광택
    ctx.globalAlpha = 0.45 + 0.2 * Math.sin(t * 2.6);
    pxRect(ctx, 7.6 * PU, 3.0 * PU, 2.2 * PU, 1.4 * PU, '#e8ffd8');
    ctx.globalAlpha = 1;
    // 눈
    const blink = (t * 1.3 + (m.id || 0)) % 4.2 < 0.12;
    if (blink) {
      pxRect(ctx, 3.4 * PU, 4.2 * PU, 1.8 * PU, 0.5 * PU, '#0e2010');
      pxRect(ctx, 7.0 * PU, 4.2 * PU, 1.8 * PU, 0.5 * PU, '#0e2010');
    } else {
      pxRect(ctx, 3.4 * PU, 3.4 * PU, 1.8 * PU, 2.0 * PU, '#0e2010');
      pxRect(ctx, 7.0 * PU, 3.4 * PU, 1.8 * PU, 2.0 * PU, '#0e2010');
      pxRect(ctx, 3.6 * PU, 3.6 * PU, 0.7 * PU, 0.8 * PU, '#ffffff');
      pxRect(ctx, 7.2 * PU, 3.6 * PU, 0.7 * PU, 0.8 * PU, '#ffffff');
    }
    // 입
    pxRect(ctx, 5.3 * PU, 5.9 * PU, 1.8 * PU, 0.9 * PU, '#2f6b34');
    pxRect(ctx, 5.6 * PU, 6.1 * PU, 1.2 * PU, 0.5 * PU, '#e88a9a');
    // 볼
    pxRect(ctx, 2.2 * PU, 5.2 * PU, 1.0 * PU, 0.8 * PU, 'rgba(240,140,150,0.5)');
    pxRect(ctx, 8.6 * PU, 5.2 * PU, 1.0 * PU, 0.8 * PU, 'rgba(240,140,150,0.5)');
    ctx.restore();
  },

  /* ---------------- 주황버섯 ---------------- */
  mushroom(ctx, m, t) {
    const air = !m.onGround;
    const hopK = air ? clamp(-m.vy / 500, 0, 1) : 0;
    const land = m.landK || 0;
    const squash = 1 - land * 0.22 + hopK * 0.1;
    const capWob = Math.sin(t * 6.5 + (m.id || 0)) * 0.10 * (air ? 1.6 : 0.7) + land * Math.sin(t * 20) * 0.12;

    ctx.save();
    ctx.scale(1 / squash, squash);
    const W = 17;
    ctx.translate(-W / 2 * PU, -16 * PU);

    // 그림자 발
    pxRect(ctx, 4.4 * PU, 14.6 * PU, 3.2 * PU, 1.6 * PU, '#6e4f2a');
    pxRect(ctx, 9.6 * PU, 14.6 * PU, 3.2 * PU, 1.6 * PU, '#6e4f2a');

    // 줄기
    pxRect(ctx, 5.4 * PU, 5.0 * PU, 6.6 * PU, 10.4 * PU, '#c99a62');
    pxRect(ctx, 5.9 * PU, 5.0 * PU, 5.6 * PU, 9.8 * PU, '#ffedd0');
    pxRect(ctx, 5.9 * PU, 5.0 * PU, 1.4 * PU, 9.8 * PU, '#f3d8ae');
    pxRect(ctx, 6.2 * PU, 6.6 * PU, 1.0 * PU, 1.0 * PU, '#e8c79a');
    pxRect(ctx, 9.4 * PU, 9.4 * PU, 1.0 * PU, 1.0 * PU, '#e8c79a');

    // 갓 (살짝 기울며 흔들림)
    ctx.save();
    ctx.translate(8.6 * PU, 5.6 * PU);
    ctx.rotate(capWob);
    ctx.translate(-8.6 * PU, -5.6 * PU);
    const cap = [
      [4.4, 11.6], [2.6, 13.4], [1.4, 14.6], [0.6, 15.4], [0.2, 15.8],
      [0.2, 15.8], [1.0, 15.0], [2.4, 13.6], [4.4, 11.6]
    ];
    for (let i = 0; i < cap.length; i++) {
      const [a, b] = cap[i];
      pxRect(ctx, (a - 0.6) * PU, (i - 0.5) * PU, (b - a + 1.2) * PU, PU * 1.35, '#7d3f0e');
    }
    for (let i = 0; i < cap.length; i++) {
      const [a, b] = cap[i];
      const c = i < 2 ? '#ffb352' : (i < 5 ? '#f79a35' : '#e8852a');
      pxRect(ctx, a * PU, (i - 0.1) * PU, (b - a) * PU, PU * 1.05, c);
    }
    // 갓 하이라이트
    pxRect(ctx, 2.2 * PU, 0.6 * PU, 4.6 * PU, 1.4 * PU, '#ffd08a');
    pxRect(ctx, 7.6 * PU, 1.6 * PU, 3.4 * PU, 1.0 * PU, '#ffc070');
    // 흰 점
    pxRect(ctx, 3.2 * PU, 2.4 * PU, 2.6 * PU, 1.8 * PU, '#fff6e2');
    pxRect(ctx, 9.6 * PU, 3.0 * PU, 2.2 * PU, 1.6 * PU, '#fff6e2');
    pxRect(ctx, 6.4 * PU, 4.2 * PU, 1.8 * PU, 1.4 * PU, '#fff6e2');
    pxRect(ctx, 13.0 * PU, 5.0 * PU, 1.8 * PU, 1.2 * PU, '#fff6e2');
    pxRect(ctx, 1.6 * PU, 5.4 * PU, 1.6 * PU, 1.2 * PU, '#fff6e2');
    ctx.restore();

    // 얼굴
    const blink = (t * 1.1 + (m.id || 0) * 1.7) % 4.6 < 0.12;
    if (blink) {
      pxRect(ctx, 6.6 * PU, 9.4 * PU, 1.7 * PU, 0.5 * PU, '#3a2410');
      pxRect(ctx, 9.4 * PU, 9.4 * PU, 1.7 * PU, 0.5 * PU, '#3a2410');
    } else {
      pxRect(ctx, 6.6 * PU, 8.2 * PU, 1.7 * PU, 2.0 * PU, '#3a2410');
      pxRect(ctx, 9.4 * PU, 8.2 * PU, 1.7 * PU, 2.0 * PU, '#3a2410');
      pxRect(ctx, 6.8 * PU, 8.4 * PU, 0.7 * PU, 0.8 * PU, '#ffffff');
      pxRect(ctx, 9.6 * PU, 8.4 * PU, 0.7 * PU, 0.8 * PU, '#ffffff');
    }
    pxRect(ctx, 5.0 * PU, 10.2 * PU, 1.2 * PU, 0.9 * PU, 'rgba(247,150,140,0.6)');
    pxRect(ctx, 11.0 * PU, 10.2 * PU, 1.2 * PU, 0.9 * PU, 'rgba(247,150,140,0.6)');
    // 입
    if (m.state === 'hurt') {
      pxRect(ctx, 7.6 * PU, 11.0 * PU, 2.2 * PU, 1.4 * PU, '#a04a44');
    } else {
      pxRect(ctx, 7.8 * PU, 11.2 * PU, 1.8 * PU, 0.8 * PU, '#b8635a');
    }
    ctx.restore();
  },

  /* ---------------- 리본돼지 ---------------- */
  pig(ctx, m, t) {
    const moving = Math.abs(m.vx) > 8;
    const run = moving ? Math.sin(t * 15 + (m.id || 0)) : Math.sin(t * 2 + (m.id || 0)) * 0.25;
    const bob = Math.abs(run) * 1.1;
    const legA = run * 1.6, legB = -run * 1.6;

    ctx.save();
    const W = 22;
    ctx.translate(-W / 2 * PU, -16 * PU - bob);
    // 그림자
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#1a1020';
    ctx.beginPath();
    ctx.ellipse(10 * PU, 16.6 * PU, 10 * PU, 2.4 * PU, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 다리 4개
    const legs = [
      { x: 4.2, ph: legA, c: '#c47a92', back: true },
      { x: 7.6, ph: legB, c: '#b06680', back: true },
      { x: 10.6, ph: legB, c: '#c47a92', back: false },
      { x: 13.6, ph: legA, c: '#d4889e', back: false }
    ];
    for (const l of legs) {
      const lift = Math.max(0, l.ph) * 1.2;
      pxRect(ctx, l.x * PU, (12 - lift) * PU, 2.2 * PU, (3.6 + lift * 0.4) * PU, l.c);
      pxRect(ctx, (l.x - 0.2) * PU, (15.2 - lift * 0.4) * PU, 2.6 * PU, 1.2 * PU, '#8f4a62');
    }

    // 몸통
    pxRect(ctx, 3.0 * PU, 4.2 * PU, 13.0 * PU, 8.6 * PU, '#a85a74');
    pxRect(ctx, 3.6 * PU, 4.4 * PU, 12.2 * PU, 7.8 * PU, '#f4acc0');
    pxRect(ctx, 3.8 * PU, 4.8 * PU, 11.8 * PU, 3.4 * PU, '#f9c4d3');
    pxRect(ctx, 4.2 * PU, 10.4 * PU, 11.0 * PU, 1.6 * PU, '#e08ea6');
    // 몸통 점
    pxRect(ctx, 5.2 * PU, 6.4 * PU, 1.0 * PU, 1.0 * PU, '#e88aa4');
    pxRect(ctx, 7.4 * PU, 5.6 * PU, 1.0 * PU, 1.0 * PU, '#e88aa4');

    // 꼬리 (말린 모양)
    const tw = Math.sin(t * 6 + (m.id || 0)) * 0.6;
    pxRect(ctx, 2.2 * PU, 5.2 * PU + tw, 1.2 * PU, 1.2 * PU, '#c47a92');
    pxRect(ctx, 1.2 * PU, 4.4 * PU + tw, 1.2 * PU, 1.4 * PU, '#c47a92');
    pxRect(ctx, 0.6 * PU, 5.4 * PU + tw, 1.0 * PU, 1.0 * PU, '#e08ea6');

    // 머리
    pxRect(ctx, 11.6 * PU, 2.6 * PU, 7.4 * PU, 8.6 * PU, '#a85a74');
    pxRect(ctx, 12.0 * PU, 3.0 * PU, 6.6 * PU, 7.8 * PU, '#f9c4d3');
    pxRect(ctx, 12.0 * PU, 3.0 * PU, 6.6 * PU, 1.8 * PU, '#fdd2de');
    // 귀
    pxRect(ctx, 13.2 * PU, 0.8 * PU, 2.4 * PU, 2.6 * PU, '#e58aa4');
    pxRect(ctx, 13.4 * PU, 1.2 * PU, 1.6 * PU, 1.8 * PU, '#f7a8bc');
    pxRect(ctx, 16.4 * PU, 1.4 * PU, 2.0 * PU, 2.6 * PU, '#e58aa4');
    // 주둥이
    pxRect(ctx, 15.4 * PU, 6.0 * PU, 3.4 * PU, 3.4 * PU, '#e58aa4');
    pxRect(ctx, 16.0 * PU, 6.8 * PU, 0.9 * PU, 1.3 * PU, '#9a4a62');
    pxRect(ctx, 17.4 * PU, 6.8 * PU, 0.9 * PU, 1.3 * PU, '#9a4a62');
    // 눈
    if (m.state === 'hurt') {
      pxRect(ctx, 13.6 * PU, 5.4 * PU, 0.6 * PU, 1.6 * PU, '#3a1420');
      pxRect(ctx, 14.8 * PU, 5.4 * PU, 0.6 * PU, 1.6 * PU, '#3a1420');
    } else {
      pxRect(ctx, 13.8 * PU, 5.0 * PU, 1.6 * PU, 1.9 * PU, '#3a1420');
      pxRect(ctx, 14.0 * PU, 5.2 * PU, 0.6 * PU, 0.7 * PU, '#ffffff');
    }
    // 볼
    pxRect(ctx, 12.6 * PU, 7.4 * PU, 1.4 * PU, 1.1 * PU, 'rgba(240,138,166,0.7)');

    // 리본 (흔들림)
    const rw = Math.sin(t * 8 + (m.id || 0)) * 0.5;
    pxRect(ctx, 4.2 * PU, 2.6 * PU, 3.2 * PU, 1.4 * PU, '#e0405a');
    ctx.save();
    ctx.translate(4.8 * PU, 3.2 * PU);
    ctx.rotate(-0.15 + rw * 0.16);
    pxRect(ctx, -1.6 * PU, -1.6 * PU, 2.0 * PU, 3.2 * PU, '#ff5c74');
    pxRect(ctx, -1.6 * PU, -1.6 * PU, 2.0 * PU, 1.0 * PU, '#ff8a9a');
    pxRect(ctx, 1.4 * PU, -1.4 * PU, 2.0 * PU, 3.0 * PU, '#ff5c74');
    pxRect(ctx, -0.4 * PU, -0.8 * PU, 1.4 * PU, 1.8 * PU, '#c22f47');
    ctx.restore();
    ctx.restore();
  },

  /* ---------------- 보스: 킹슬라임 ---------------- */
  kingSlime(ctx, m, t) {
    const air = !m.onGround;
    const land = m.landK || 0;
    const crouch = m.pose === 'crouch' ? 0.84 : (air ? 1.05 : 1);
    const jiggle = Math.sin(t * 2.2) * 0.02 + Math.sin(t * 7.3) * 0.006;
    const sy = crouch + jiggle - land * 0.16;
    const jitter = m.hurtTimer > 0 ? Math.sin(t * 70) * 2.4 : 0;

    ctx.save();
    ctx.translate(jitter, 0);
    ctx.scale(1 / sy, sy);

    const halfW = [7, 11, 13.6, 15.2, 16.2, 16.8, 17.2, 17.4, 17.4, 17.2, 16.8, 16.2, 15.2, 13.8, 11.8, 9.2];
    const rowH = 1.7;
    const H = halfW.length * rowH;
    const wob = Math.sin(t * 3.1) * 0.35;

    // 외곽선
    for (let i = 0; i < halfW.length; i++) {
      const hw = halfW[i] + 0.7 + Math.sin(t * 2.6 + i * 0.55) * 0.28 + wob * 0.3;
      pxRect(ctx, -hw * PU, -H * PU + i * rowH * PU - 0.6, hw * 2 * PU, rowH * PU + 1.2, '#0f3a1c');
    }
    // 몸통
    for (let i = 0; i < halfW.length; i++) {
      const hw = halfW[i] + Math.sin(t * 2.6 + i * 0.55) * 0.3 + wob * 0.3;
      const c = i < 3 ? '#63c466' : (i > 12 ? '#328a3c' : i > 9 ? '#46a84e' : '#4cae52');
      pxRect(ctx, -hw * PU, -H * PU + i * rowH * PU, hw * 2 * PU, rowH * PU + 0.6, c);
      // 볼록한 광택 (좌측)
      if (i > 2 && i < 11) {
        pxRect(ctx, -hw * 0.86 * PU, -H * PU + i * rowH * PU, 1.6 * PU, rowH * PU, 'rgba(150,225,130,0.22)');
      }
    }
    // 하이라이트
    pxRect(ctx, -12 * PU, -H * PU + 1.6 * PU, 9 * PU, 2.2 * PU, '#9ce88a');
    pxRect(ctx, -13 * PU, -H * PU + 4.2 * PU, 5 * PU, 1.6 * PU, '#7fd96c');
    ctx.globalAlpha = 0.32 + 0.16 * Math.sin(t * 3);
    pxRect(ctx, 3 * PU, -H * PU + 2.6 * PU, 7 * PU, 2 * PU, '#d6ffd8');
    ctx.globalAlpha = 1;
    // 젤리 속 기포
    ctx.globalAlpha = 0.16;
    pxRect(ctx, -6 * PU, -H * PU + 9 * PU, 3 * PU, 2 * PU, '#eafff0');
    pxRect(ctx, 7 * PU, -H * PU + 11 * PU, 2 * PU, 1.6 * PU, '#eafff0');
    ctx.globalAlpha = 1;

    // 얼굴
    const eyeY = -H * PU + 8.2 * PU;
    const angry = (m.phase && m.phase !== 'idle') || m.hurtTimer > 0;
    const hurt = m.hurtTimer > 0;
    if (hurt) {
      // 피격: 눈 질끈
      pxRect(ctx, -11 * PU, eyeY + 0.6 * PU, 6 * PU, 1.4 * PU, '#16220f');
      pxRect(ctx, 5 * PU, eyeY + 0.6 * PU, 6 * PU, 1.4 * PU, '#16220f');
      pxRect(ctx, -10 * PU, eyeY - 0.6 * PU, 4 * PU, 1.0 * PU, '#1c5228');
      pxRect(ctx, 6 * PU, eyeY - 0.6 * PU, 4 * PU, 1.0 * PU, '#1c5228');
    } else {
      pxRect(ctx, -11 * PU, eyeY, 6 * PU, 4.4 * PU, '#ffffff');
      pxRect(ctx, 5 * PU, eyeY, 6 * PU, 4.4 * PU, '#ffffff');
      pxRect(ctx, -9.6 * PU, eyeY + 0.7 * PU, 3.2 * PU, 3.0 * PU, '#16220f');
      pxRect(ctx, 6.4 * PU, eyeY + 0.7 * PU, 3.2 * PU, 3.0 * PU, '#16220f');
      pxRect(ctx, -8.8 * PU, eyeY + 1.3 * PU, 1.2 * PU, 1.2 * PU, '#ffffff');
      pxRect(ctx, 7.2 * PU, eyeY + 1.3 * PU, 1.2 * PU, 1.2 * PU, '#ffffff');
      // 눈썹
      if (angry) {
        pxRect(ctx, -12.4 * PU, eyeY - 1.8 * PU, 7 * PU, 1.7 * PU, '#143f1e');
        pxRect(ctx, 5.4 * PU, eyeY - 1.8 * PU, 7 * PU, 1.7 * PU, '#143f1e');
        pxRect(ctx, -11.4 * PU, eyeY - 2.6 * PU, 5 * PU, 1.0 * PU, '#0f3416');
        pxRect(ctx, 6.4 * PU, eyeY - 2.6 * PU, 5 * PU, 1.0 * PU, '#0f3416');
      } else {
        pxRect(ctx, -11.6 * PU, eyeY - 1.2 * PU, 6 * PU, 1.2 * PU, '#1c5228');
        pxRect(ctx, 5.6 * PU, eyeY - 1.2 * PU, 6 * PU, 1.2 * PU, '#1c5228');
      }
    }

    // 입
    const mouthY = eyeY + 5.8 * PU;
    if (hurt) {
      pxRect(ctx, -6 * PU, mouthY, 12 * PU, 3.2 * PU, '#5a1418');
      pxRect(ctx, -5 * PU, mouthY + 0.6 * PU, 10 * PU, 1.6 * PU, '#a83038');
    } else if (angry) {
      pxRect(ctx, -6.4 * PU, mouthY, 12.8 * PU, 5.0 * PU, '#5a1418');
      pxRect(ctx, -5.4 * PU, mouthY + 0.9 * PU, 10.8 * PU, 3.0 * PU, '#a83038');
      pxRect(ctx, -4.6 * PU, mouthY, 2.2 * PU, 1.8 * PU, '#ffffff');
      pxRect(ctx, 2.4 * PU, mouthY, 2.2 * PU, 1.8 * PU, '#ffffff');
      pxRect(ctx, -2.0 * PU, mouthY + 2.6 * PU, 4.0 * PU, 1.8 * PU, '#e86a72');
    } else {
      pxRect(ctx, -5.2 * PU, mouthY, 10.4 * PU, 1.8 * PU, '#2f6b34');
      pxRect(ctx, -4.0 * PU, mouthY + 0.6 * PU, 8.0 * PU, 0.7 * PU, '#5aa05e');
    }
    // 볼
    pxRect(ctx, -13 * PU, eyeY + 3.4 * PU, 3 * PU, 2 * PU, 'rgba(232,138,154,0.8)');
    pxRect(ctx, 10 * PU, eyeY + 3.4 * PU, 3 * PU, 2 * PU, 'rgba(232,138,154,0.8)');

    // 왕관
    const cy = -H * PU;
    const tw = Math.sin(t * 4) * 0.5 + 0.5;
    const tw2 = Math.sin(t * 4 + 2.1) * 0.5 + 0.5;
    pxRect(ctx, -10.4 * PU, cy - 2.0 * PU, 20.8 * PU, 4.0 * PU, '#b8780e');
    pxRect(ctx, -10.4 * PU, cy - 2.0 * PU, 20.8 * PU, 1.4 * PU, '#ffe27a');
    pxRect(ctx, -9.4 * PU, cy - 5.4 * PU, 3.6 * PU, 4.2 * PU, '#f2c53c');
    pxRect(ctx, -1.8 * PU, cy - 7.0 * PU, 3.6 * PU, 5.8 * PU, '#f2c53c');
    pxRect(ctx, 5.8 * PU, cy - 5.4 * PU, 3.6 * PU, 4.2 * PU, '#f2c53c');
    pxRect(ctx, -9.4 * PU, cy - 5.4 * PU, 1.2 * PU, 4.2 * PU, '#ffe98a');
    pxRect(ctx, -1.8 * PU, cy - 7.0 * PU, 1.2 * PU, 5.8 * PU, '#ffe98a');
    pxRect(ctx, 5.8 * PU, cy - 5.4 * PU, 1.2 * PU, 4.2 * PU, '#ffe98a');
    // 보석
    pxRect(ctx, -8.0 * PU, cy - 4.2 * PU, 1.8 * PU, 1.8 * PU, tw > 0.5 ? '#ff7a8e' : '#ff5a6e');
    pxRect(ctx, -1.0 * PU, cy - 6.0 * PU, 1.8 * PU, 1.8 * PU, '#5cd0ff');
    pxRect(ctx, 6.4 * PU, cy - 4.2 * PU, 1.8 * PU, 1.8 * PU, '#8bff9e');
    // 왕관 반짝임
    ctx.globalAlpha = 0.55 + 0.45 * tw;
    pxRect(ctx, 8.6 * PU, cy - 6.4 * PU, 1.0 * PU, 1.0 * PU, '#ffffff');
    pxRect(ctx, -4.4 * PU, cy - 7.8 * PU, 0.8 * PU, 0.8 * PU, '#fff8d0');
    ctx.globalAlpha = 1;
    if (tw > 0.8) {
      const s = (tw - 0.8) * 30;
      ctx.globalAlpha = 0.8;
      pxRect(ctx, 9.1 * PU, cy - 6.4 * PU - s, 0.6 * PU, (1.0 + s * 2) * PU, '#ffffff');
      pxRect(ctx, 9.1 * PU - s, cy - 6.4 * PU + 0.2 * PU, (1.0 + s * 2) * PU, 0.6 * PU, '#ffffff');
      ctx.globalAlpha = 1;
    }
    if (tw2 > 0.86) {
      pxRect(ctx, -4.4 * PU - 3, cy - 7.8 * PU - 3, 7, 7, 'rgba(255,250,210,0.7)');
    }

    // 분노 오라 (발치 붉은 기운)
    if (angry && !hurt) {
      ctx.globalAlpha = 0.22 + 0.12 * Math.sin(t * 10);
      ctx.fillStyle = '#ff5a3c';
      ctx.beginPath();
      ctx.ellipse(0, -3, 22 * PU, 6 * PU, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // 슬램/점프 예고 — 발밑 경고 링
    if (m.phase === 'slam_wind' || m.phase === 'jump_wind') {
      const pk = 0.5 + 0.5 * Math.sin(t * 16);
      ctx.globalAlpha = 0.25 + 0.35 * pk;
      ctx.strokeStyle = '#ff7a4a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -2, (24 + pk * 8) * PU, (7 + pk * 2) * PU, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  },

  /* ============================================================
     드롭 아이템
     ============================================================ */
  /* ---------------- 5단계: 별빛 정령 ---------------- */
  starSprite(ctx, m, t) {
    const bob = Math.sin(t * 3 + (m.id || 0)) * 3;
    const hurt = m.state === 'hurt';
    const sway = Math.sin(t * 2.4 + (m.id || 0)) * 2;
    ctx.save();
    ctx.translate(0, -20 + bob);
    // 후광
    ctx.save();
    ctx.globalAlpha = 0.3 + 0.16 * Math.sin(t * 4 + (m.id || 0));
    const g = ctx.createRadialGradient(0, 0, 3, 0, 0, 26);
    g.addColorStop(0, 'rgba(220,235,255,0.85)');
    g.addColorStop(1, 'rgba(150,180,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 로맨틱 로브
    for (let i = 0; i < 5; i++) {
      const w = 21 - i * 3;
      pxRect(ctx, -w / 2 + sway * (i / 5), 3 + i * 3.2, w, 3.4,
        i < 2 ? '#cfe0ff' : i < 4 ? '#9fb4ea' : '#7a8fd0');
    }
    // 머리
    pixelCircle(ctx, 0, -2, 8, '#eef4ff');
    pixelCircle(ctx, sway * 0.25, -3, 6, '#ffffff');
    // 눈
    if (hurt) {
      pxRect(ctx, -5, -4, 3, 1.6, '#5a6ab0');
      pxRect(ctx, 2, -4, 3, 1.6, '#5a6ab0');
    } else {
      pxRect(ctx, -5, -5, 2.6, 4, '#3a4a88');
      pxRect(ctx, 2.4, -5, 2.6, 4, '#3a4a88');
      pxRect(ctx, -4.6, -4.4, 1, 1.2, '#ffffff');
      pxRect(ctx, 2.8, -4.4, 1, 1.2, '#ffffff');
    }
    pxRect(ctx, -1.4, 1, 2.8, 1, '#8a9ad0');
    // 머리 위 작은 별
    const tw = 0.55 + 0.45 * Math.sin(t * 6 + (m.id || 0));
    ctx.save();
    ctx.globalAlpha = tw;
    pxRect(ctx, -1, -16, 2, 8, '#ffffff');
    pxRect(ctx, -4, -13.4, 8, 2, '#ffffff');
    pxRect(ctx, -2, -14.6, 4, 4, '#e8f0ff');
    ctx.restore();
    ctx.restore();
  },

  /* ---------------- 5단계: 수정 골렘 ---------------- */
  crystalGolem(ctx, m, t) {
    const walk = Math.abs(m.vx) > 8 ? Math.sin(t * 8 + (m.id || 0)) * 2.5 : 0;
    const land = m.landK || 0;
    const hurt = m.state === 'hurt';
    ctx.save();
    ctx.scale(1 + land * 0.12, 1 - land * 0.14);
    // 다리
    pxRect(ctx, -20, -16 + Math.max(0, walk), 13, 16, '#3b4470');
    pxRect(ctx, 7, -16 + Math.max(0, -walk), 13, 16, '#333b62');
    pxRect(ctx, -22, -4, 16, 5, '#2a3156');
    pxRect(ctx, 6, -4, 16, 5, '#262c4c');
    // 몸통 (바위 + 수정)
    pxRect(ctx, -24, -56, 48, 40, '#4a5580');
    pxRect(ctx, -24, -56, 48, 6, '#6a7ab0');
    pxRect(ctx, -24, -22, 48, 6, '#333b62');
    pxRect(ctx, -18, -50, 12, 8, '#5a68a0');
    pxRect(ctx, 4, -46, 10, 6, '#5a68a0');
    // 가슴의 빛나는 수정
    const pulse = 0.55 + 0.45 * Math.sin(t * 3 + (m.id || 0));
    ctx.save();
    ctx.globalAlpha = pulse;
    pxRect(ctx, -6, -44, 12, 16, '#9fd8ff');
    pxRect(ctx, -4, -42, 8, 12, '#e8fbff');
    pxRect(ctx, -2, -38, 4, 8, '#ffffff');
    ctx.restore();
    // 어깨 수정 (뾰족)
    ctx.fillStyle = '#8fb4ea';
    ctx.beginPath(); ctx.moveTo(-30, -54); ctx.lineTo(-22, -76); ctx.lineTo(-14, -54); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#cfe4ff';
    ctx.beginPath(); ctx.moveTo(-28, -56); ctx.lineTo(-22, -72); ctx.lineTo(-17, -56); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8fb4ea';
    ctx.beginPath(); ctx.moveTo(14, -54); ctx.lineTo(23, -80); ctx.lineTo(31, -54); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#cfe4ff';
    ctx.beginPath(); ctx.moveTo(17, -56); ctx.lineTo(23, -76); ctx.lineTo(28, -56); ctx.closePath(); ctx.fill();
    // 팔
    pxRect(ctx, -34, -48 + walk * 0.4, 12, 26, '#414b76');
    pxRect(ctx, 22, -48 - walk * 0.4, 12, 26, '#3a436a');
    pxRect(ctx, -36, -22 + walk * 0.4, 14, 9, '#525d8c');
    pxRect(ctx, 22, -22 - walk * 0.4, 14, 9, '#4a5480');
    // 머리
    pxRect(ctx, -14, -74, 28, 20, '#525d8c');
    pxRect(ctx, -14, -74, 28, 4, '#6f7cae');
    // 눈 (빛나는)
    if (hurt) {
      pxRect(ctx, -9, -66, 6, 2, '#ff9a9a');
      pxRect(ctx, 4, -66, 6, 2, '#ff9a9a');
    } else {
      ctx.save();
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 4);
      pxRect(ctx, -9, -68, 6, 6, '#bff2ff');
      pxRect(ctx, 4, -68, 6, 6, '#bff2ff');
      pxRect(ctx, -7.6, -66.4, 3, 3, '#ffffff');
      pxRect(ctx, 5.4, -66.4, 3, 3, '#ffffff');
      ctx.restore();
    }
    pxRect(ctx, -4, -58, 8, 2, '#2a3156');
    ctx.restore();
  },

  /* ---------------- 5단계 2차 보스: 별빛 수호자 아르카 ---------------- */
  starGuardian(ctx, m, t) {
    const bob = Math.sin(t * 1.8 + (m.id || 0)) * 4;
    const rage = !!m.rage;
    const hurt = m.state === 'hurt' && Math.floor(t * 20) % 2 === 0;
    ctx.save();
    if (hurt) ctx.globalAlpha *= 0.72;
    ctx.translate(0, bob);

    // 뒤 광혜
    ctx.save();
    ctx.globalAlpha = 0.26 + 0.12 * Math.sin(t * 2.2) + (rage ? 0.14 : 0);
    const g = ctx.createRadialGradient(0, -74, 6, 0, -74, 92);
    g.addColorStop(0, rage ? 'rgba(220,180,255,0.95)' : 'rgba(190,215,255,0.9)');
    g.addColorStop(1, 'rgba(140,160,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, -74, 92, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 수호자의 날개 같은 빛줄기
    ctx.save();
    ctx.globalAlpha = 0.28 + 0.1 * Math.sin(t * 3);
    ctx.fillStyle = rage ? '#c8a8ff' : '#a8c8ff';
    for (const dir of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const a = 0.5 + i * 0.16 + Math.sin(t * 2 + i) * 0.04;
        ctx.beginPath();
        ctx.moveTo(0, -74);
        ctx.lineTo(dir * Math.cos(a) * (54 + i * 12), -74 - Math.sin(a) * (44 + i * 8));
        ctx.lineTo(dir * Math.cos(a + 0.09) * (52 + i * 12), -74 - Math.sin(a + 0.09) * (42 + i * 8));
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    // 로부 (아래로 퍼지는 자락)
    const sway = Math.sin(t * 1.6) * 4;
    ctx.fillStyle = '#2a2752';
    ctx.beginPath();
    ctx.moveTo(-19, -64);
    ctx.quadraticCurveTo(-32, -32, -42 + sway, 2);
    ctx.lineTo(42 + sway, 2);
    ctx.quadraticCurveTo(32, -32, 19, -64);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3d3a7c';
    ctx.beginPath();
    ctx.moveTo(-12, -62);
    ctx.quadraticCurveTo(-20, -30, -24 + sway, 0);
    ctx.lineTo(12 + sway, 0);
    ctx.quadraticCurveTo(18, -32, 12, -62);
    ctx.closePath();
    ctx.fill();
    // 로부 별가루
    for (let i = 0; i < 6; i++) {
      const a = t * 1.4 + i * 1.1;
      ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(a));
      pxRect(ctx, Math.sin(a) * (16 + i * 3) + sway * 0.3, -46 + i * 7, 2, 2, '#dfe8ff');
    }
    ctx.globalAlpha = 1;
    // 가슴 별 문양
    const pulse = 0.6 + 0.4 * Math.sin(t * 3.4);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = rage ? '#e8d0ff' : '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const rr = i % 2 ? 4 : 10;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, -58 + Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, -58 + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 어깨 덮개
    pxRect(ctx, -24, -68, 12, 9, '#4a4e92');
    pxRect(ctx, 12, -68, 12, 9, '#4a4e92');
    pxRect(ctx, -24, -68, 12, 3, '#7a7ec8');
    pxRect(ctx, 12, -68, 12, 3, '#7a7ec8');

    // 머리 / 얼굴 (빛의 가면)
    pixelCircle(ctx, 0, -82, 13, '#dfe8ff');
    pixelCircle(ctx, 0, -83, 10, '#f4f8ff');
    ctx.fillStyle = '#2a2752';
    ctx.beginPath();
    ctx.moveTo(-11, -84);
    ctx.quadraticCurveTo(0, -98, 11, -84);
    ctx.quadraticCurveTo(0, -78, -11, -84);
    ctx.closePath();
    ctx.fill();
    if (hurt) {
      pxRect(ctx, -7, -84, 5, 1.6, '#c85a8a');
      pxRect(ctx, 2, -84, 5, 1.6, '#c85a8a');
    } else {
      ctx.save();
      ctx.globalAlpha = 0.85 + 0.15 * Math.sin(t * 5);
      pxRect(ctx, -7, -85, 4.6, 3.4, rage ? '#ffb0d8' : '#8fd8ff');
      pxRect(ctx, 2.4, -85, 4.6, 3.4, rage ? '#ffb0d8' : '#8fd8ff');
      ctx.restore();
    }

    // 관 (별빛 티아라)
    ctx.fillStyle = '#c8d4ff';
    ctx.beginPath();
    ctx.moveTo(-13, -95); ctx.lineTo(-8, -104); ctx.lineTo(-3, -96);
    ctx.lineTo(0, -107); ctx.lineTo(3, -96); ctx.lineTo(8, -104); ctx.lineTo(13, -95);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-1.4, -106, 2.8, 8);
    ctx.fillRect(-4, -103, 8, 2.4);

    // 뒤로 도는 별 고리 (halo)
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.25 * Math.sin(t * 2.6);
    ctx.strokeStyle = rage ? '#e0b0ff' : '#cfe4ff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, -104, 26, 7, Math.sin(t * 0.5) * 0.12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 지팡이 (별이 달린)
    ctx.strokeStyle = '#8f9ad8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(34, 0);
    ctx.lineTo(34, -92);
    ctx.stroke();
    ctx.strokeStyle = '#c8d4ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(35, -4);
    ctx.lineTo(35, -88);
    ctx.stroke();
    const starPulse = 1 + 0.12 * Math.sin(t * 5);
    ctx.save();
    ctx.translate(34, -100);
    ctx.scale(starPulse, starPulse);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI / 5) * i - Math.PI / 2;
      const rr = i % 2 ? 4.4 : 11;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = rage ? 'rgba(220,160,255,0.8)' : 'rgba(160,200,255,0.8)';
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 주위를 도는 작은 별 2개
    for (let i = 0; i < 2; i++) {
      const a = t * 2.2 + i * Math.PI;
      const ox = Math.cos(a) * 44;
      const oy = -66 + Math.sin(a) * 16;
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.4 * Math.abs(Math.sin(a * 2));
      ctx.translate(ox, oy);
      ctx.fillStyle = rage ? '#ffc8e8' : '#e8f0ff';
      ctx.beginPath();
      for (let j = 0; j < 10; j++) {
        const ang = (Math.PI / 5) * j - Math.PI / 2;
        const rr = j % 2 ? 1.8 : 4.4;
        if (j === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
        else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  },

  drawDrop(ctx, d, cam, t) {
    const sx = d.x - cam.x;
    const sy = d.y;
    if (sx < -40 || sx > GAME_W + 40) return;
    const bob = Math.sin(t * 5 + d.seed) * 2;

    // 바닥 그림자
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#0a1a0a';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 1, 9, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = d.life < 2 ? (Math.floor(t * 10) % 2 ? 0.35 : 1) : 1;
    if (d.kind === 'meso') {
      const spin = Math.abs(Math.cos(t * 4 + d.seed));
      const w = 4 + spin * 12;
      ctx.translate(sx, sy - 8 + bob);
      pxRect(ctx, -w / 2 - 1, -6, w + 2, 12, '#8a6a12');
      pxRect(ctx, -w / 2, -5, w, 10, '#f7d34a');
      if (w > 8) {
        pxRect(ctx, -w / 2 + 2, -3, 2, 6, '#fff0a8');
        pxRect(ctx, -1, -2, 2, 4, '#c99a17');
        pxRect(ctx, w / 2 - 3, -2, 1.6, 4, '#d8a82a');
      }
      // 반짝임
      if (spin > 0.9) pxRect(ctx, w / 2 + 1, -8, 2, 2, '#fffbe0');
    } else if (d.kind === 'equip') {
      const it = ITEMS[d.itemId] || { rare: 0 };
      ctx.translate(sx, sy - 17 + bob);
      const glow = it.rare >= 2 ? 'rgba(255,200,80,0.55)' : it.rare === 1 ? 'rgba(140,215,255,0.42)' : 'rgba(255,255,255,0.26)';
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 5 + d.seed);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // 회전하는 별가루
      for (let i = 0; i < 3; i++) {
        const a = t * 2 + i * 2.1 + d.seed;
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4 + i);
        pxRect(ctx, Math.cos(a) * 16, Math.sin(a) * 12, 2, 2, it.rare >= 2 ? '#ffe9a0' : '#e8f6ff');
      }
      ctx.globalAlpha = 1;
      this.itemIcon(ctx, 0, 0, 1.3, d.itemId);
    } else if (d.kind === 'piece' || d.kind === 'score') {
      const meta = (typeof MELODY_PIECES !== 'undefined' && MELODY_PIECES[d.itemId]) || { color: '#ffe9a6' };
      ctx.translate(sx, sy - 16 + bob);
      ctx.save();
      ctx.globalAlpha = 0.4 + 0.3 * Math.sin(t * 5 + d.seed);
      ctx.fillStyle = meta.color;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = 0.85 + 0.15 * Math.sin(t * 8);
      this.melodyNoteIcon(ctx, 0, 0, 1.15, meta.color);
      ctx.restore();
    } else if (d.kind === 'mat') {
      const m = MATERIALS[d.itemId] || { color: '#ffffff' };
      ctx.translate(sx, sy - 14 + bob);
      ctx.save();
      ctx.globalAlpha = 0.38 + 0.24 * Math.sin(t * 6 + d.seed);
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      this.matIcon(ctx, 0, 0, 1, d.itemId);
    } else {
      ctx.translate(sx, sy - 11 + bob);
      const c = d.kind === 'hp' ? '#ff5c6e' : '#5ca8ff';
      const c2 = d.kind === 'hp' ? '#b32438' : '#2456a8';
      pxRect(ctx, -6, -9, 12, 3, '#cfd8e2');
      pxRect(ctx, -5, -12, 10, 3, '#8a94a3');
      pxRect(ctx, -5.6, -12, 3, 1, '#e8eef5');
      pxRect(ctx, -6, -6, 12, 12, c2);
      pxRect(ctx, -5, -6, 10, 10, c);
      pxRect(ctx, -4.5, -5, 3, 3, 'rgba(255,255,255,0.75)');
      pxRect(ctx, -1.5, -2, 3, 5, '#ffffff');
      pxRect(ctx, -3, -0.5, 6, 2, '#ffffff');
    }
    ctx.restore();
  },

  /* ============================================================
     4단계 — 은동이 (강아지 파트너 펫)
     라테일풍 시트와 기존 1px SD 폴백, 발끝 기준점
     ============================================================ */
  drawPetCosmetics(ctx, equip, t) {
    if (!ctx || !equip) return;
    try {
      const neck = equip.neck;
      const head = equip.head;
      const face = equip.face;
      if (neck === 'maple_scarf') {
        /* 목 둘레 띠, 앞쪽 매듭, 바람에 날리는 두 자락 */
        ctx.fillStyle = '#b93631';
        ctx.beginPath(); ctx.ellipse(104, 56, 17, 6.5, -0.06, 0, Math.PI * 2); ctx.fill();
        pxRect(ctx, 90, 51, 28, 4, '#e9583d');
        pxRect(ctx, 101, 57, 7, 7, '#9b2b2d');
        ctx.fillStyle = '#d84435';
        ctx.beginPath(); ctx.moveTo(97, 58); ctx.lineTo(89, 59); ctx.lineTo(85, 70); ctx.lineTo(98, 65); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(108, 58); ctx.lineTo(116, 60); ctx.lineTo(123 + Math.sin(t * 5) * 2, 67); ctx.lineTo(108, 64); ctx.closePath(); ctx.fill();
        pxRect(ctx, 91, 60, 5, 2, '#f59a54');
      }
      if (head === 'golden_crown') {
        /* 세 꼭짓점 금관과 루비 */
        ctx.fillStyle = '#8d5c1c';
        ctx.fillRect(91, 13, 29, 5);
        ctx.fillStyle = '#e7ad32';
        ctx.beginPath(); ctx.moveTo(92, 14); ctx.lineTo(93, 5); ctx.lineTo(101, 11); ctx.lineTo(105, 3); ctx.lineTo(111, 11); ctx.lineTo(119, 5); ctx.lineTo(119, 15); ctx.closePath(); ctx.fill();
        pxRect(ctx, 93, 14, 26, 4, '#f5cf62');
        pxRect(ctx, 104, 9, 4, 4, '#c63238');
        pxRect(ctx, 105, 9, 2, 2, '#ff8790');
      }
      if (face === 'adventurer_goggles') {
        /* 이마에 올린 가죽 밴드와 호박빛 놋쇠 테 두 렌즈 — 눈은 가리지 않는다 */
        pxRect(ctx, 94, 18, 29, 5, '#553722');
        pxRect(ctx, 96, 19, 24, 2, '#a87946');
        for (const x of [99, 115]) {
          ctx.fillStyle = '#80542c';
          ctx.beginPath(); ctx.arc(x, 23, 6.8, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#d5a344';
          ctx.beginPath(); ctx.arc(x, 23, 5.0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,174,57,0.42)';
          ctx.beginPath(); ctx.arc(x, 23, 3.5, 0, Math.PI * 2); ctx.fill();
          pxRect(ctx, x - 2, 20, 2, 2, 'rgba(255,242,186,0.9)');
        }
        pxRect(ctx, 104, 22, 6, 2, '#aa763c');
      }
      if (head === 'sprout_hairpin') {
        /* 작은 줄기와 서로 다른 두 잎 */
        pxStroke(ctx, 105, 14, 105, 5, 2, '#4a873c');
        ctx.fillStyle = '#4f9b49';
        ctx.beginPath(); ctx.moveTo(104, 9); ctx.quadraticCurveTo(92, 2, 95, 0); ctx.quadraticCurveTo(103, 0, 106, 7); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#7acb63';
        ctx.beginPath(); ctx.moveTo(106, 8); ctx.quadraticCurveTo(110, -2, 117, 1); ctx.quadraticCurveTo(118, 8, 108, 11); ctx.closePath(); ctx.fill();
        pxStroke(ctx, 100, 5, 104, 8, 1, '#b4e985');
        pxStroke(ctx, 112, 3, 108, 8, 1, '#d0f39b');
      }
    } catch (e) { /* 장식은 실패해도 펫 프레임 렌더를 막지 않는다 */ }
  },

  drawPet(ctx, sx, sy, pet, t, cosmetics) {
    if (sx < -90 || sx > GAME_W + 90) return 0;
    const sheetConfig = PET_SHEET_CONFIG.eundong;
    const sheetImage = PetSheet.readyImage();
    if (sheetImage && sheetConfig) {
      const trotting = Math.abs(pet.vx || 0) > 22 || pet.state === 'fetch';
      const frame = trotting
        ? Math.floor(t * 9) % sheetConfig.frames
        : Math.floor(t * 3) % 2 * 2;
      ctx.save();
      ctx.translate(Math.round(sx), Math.round(sy));
      ctx.scale(0.5, 0.5);
      if (pet.facing < 0) ctx.scale(-1, 1);
      ctx.translate(-sheetConfig.anchorX, -sheetConfig.anchorY);
      ctx.drawImage(
        sheetImage,
        frame * sheetConfig.cellW, 0, sheetConfig.cellW, sheetConfig.cellH,
        0, 0, sheetConfig.cellW, sheetConfig.cellH
      );
      this.drawPetCosmetics(ctx, cosmetics, t);
      ctx.restore();
      return 0;
    }

    const S = sd_pet(pet, t);
    ctx.save();
    ctx.translate(Math.round(sx), Math.round(sy + S.meta.offsetY));
    ctx.scale(pet.facing < 0 ? -1 : 1, 1);
    ctx.translate(-SD_PET_ANCHOR_X, -SD_PET_ANCHOR_Y);
    S.outline(SDC.dark, 1, 1);
    S.blit(ctx, 0, 0);
    ctx.restore();
    return S.meta.offsetY;
  },

  /* ============================================================
     마을 모닥불
     ============================================================ */
  /* 꺼진 모닥불 — 재와 장작, 재 아래의 아주 약한 불씨 */
  campfireCold(ctx, sx, baseY, t, near) {
    const ember = 0.5 + 0.5 * Math.sin(t * 1.7);
    ctx.save();
    const stones = [[-38, -4], [-28, -8], [-14, -9.5], [1, -9.5], [15, -9], [28, -6], [37, -2]];
    for (const [ox, oy] of stones) {
      pxRect(ctx, sx + ox - 7, baseY + oy - 6, 15, 9, '#6e7278');
      pxRect(ctx, sx + ox - 7, baseY + oy - 6, 15, 3, '#8a8e94');
      pxRect(ctx, sx + ox - 7, baseY + oy + 1, 15, 2, '#4c5056');
    }
    ctx.save();
    ctx.translate(sx, baseY - 2);
    ctx.rotate(0.30);
    pxRect(ctx, -28, -6, 56, 11, '#4a3a2c');
    pxRect(ctx, -28, -6, 56, 3.6, '#5f4b38');
    ctx.restore();
    ctx.save();
    ctx.translate(sx, baseY - 3);
    ctx.rotate(-0.28);
    pxRect(ctx, -25, -6, 50, 10, '#40332a');
    pxRect(ctx, -25, -6, 50, 3.2, '#54443a');
    ctx.restore();
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 7; i++) {
      pxRect(ctx, sx - 22 + i * 7, baseY - 3 - (i % 3), 6, 2, i % 2 ? '#8a8378' : '#a39a8c');
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(sx, baseY - 7, 1, sx, baseY - 7, 20);
    g.addColorStop(0, `rgba(255,110,50,${0.10 + ember * 0.16})`);
    g.addColorStop(1, 'rgba(255,90,30,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(sx, baseY - 7, 20, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    pxRect(ctx, sx - 3, baseY - 8, 6, 2, `rgba(255,140,60,${0.35 + ember * 0.35})`);
    if (near) {
      ctx.globalAlpha = 0.55 + 0.35 * Math.sin(t * 5);
      ctx.strokeStyle = '#ffe9a6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx, baseY, 50, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  },

  /* 거꾸로 매달린 집 — 잔향의 마을 천장 소품 (지붕이 아래를 향한다) */
  hangHouse(ctx, d, cam, t) {
    const x = d.x - cam.x;
    const y = d.y || 110;
    const s = d.s || 1;
    if (x < -220 || x > GAME_W + 220) return;
    const sway = Math.sin(t * 0.8 + d.x * 0.01) * 1.6;
    ctx.save();
    ctx.translate(x + sway, y);
    ctx.scale(s, s);
    /* 천장에 매다는 밧줄 — 집 위쪽에서 시작 */
    pxRect(ctx, -2, -90, 4, 92, '#2a3648');
    /* 집 몸체 (천장에 붙어 있다) */
    pxRect(ctx, -42, 0, 84, 50, '#3a4a68');
    pxRect(ctx, -42, 0, 84, 5, '#50628a');
    pxRect(ctx, -42, 46, 84, 4, '#2a3650');
    /* 창문 — 안쪽의 따뜻한 빛이 아래로 샌다 */
    pxRect(ctx, -28, 12, 20, 18, '#2a3448');
    pxRect(ctx, 8, 12, 20, 18, '#2a3448');
    ctx.globalAlpha = 0.55 + 0.2 * Math.sin(t * 2 + d.x * 0.03);
    pxRect(ctx, -26, 14, 16, 14, '#ffd98a');
    pxRect(ctx, 10, 14, 16, 14, '#ffd98a');
    ctx.globalAlpha = 1;
    /* 문도 거꾸로 — 경첩이 위에 달린 문 */
    pxRect(ctx, -9, 20, 18, 30, '#3a4458');
    pxRect(ctx, -7, 22, 14, 26, '#2a3448');
    /* 거꾸로 된 지붕 — 밑변은 몸체에, 꼭대기는 아래로 */
    ctx.fillStyle = '#2c3a58';
    ctx.beginPath();
    ctx.moveTo(-54, 50); ctx.lineTo(54, 50); ctx.lineTo(0, 96);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a4a6e';
    ctx.beginPath();
    ctx.moveTo(-54, 50); ctx.lineTo(54, 50); ctx.lineTo(44, 58); ctx.lineTo(0, 94); ctx.lineTo(-44, 58);
    ctx.closePath(); ctx.fill();
    /* 처마에 매달린 작은 등 */
    pxRect(ctx, 40, 56, 2, 12, '#3a4458');
    ctx.globalAlpha = 0.75;
    pxRect(ctx, 37, 66, 8, 8, '#a8f0ff');
    ctx.globalAlpha = 1;
    ctx.restore();
  },

  hangLamp(ctx, d, cam, t) {
    const x = d.x - cam.x;
    const y = d.y || 140;
    if (x < -40 || x > GAME_W + 40) return;
    const sway = Math.sin(t * 1.1 + d.x * 0.02) * 2.2;
    ctx.save();
    ctx.translate(x + sway, y);
    pxRect(ctx, -1, -26, 2, 26, '#3a4458');
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + d.x * 0.01);
    ctx.globalAlpha = 0.20 + pulse * 0.18;
    ctx.fillStyle = '#8fe8ff';
    ctx.beginPath(); ctx.arc(0, 6, 22, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    pxRect(ctx, -5, -2, 10, 14, '#2a3448');
    pxRect(ctx, -4, 0, 8, 10, '#a8f0ff');
    ctx.restore();
  },

  campfire(ctx, x, baseY, cam, t, near, lit) {
    const sx = x - cam.x;
    if (sx < -160 || sx > GAME_W + 160) return;
    /* 3단계 — 첫불 전에는 꺼진 화로: 돌테두리·장작·차가운 재와 아주 약한 불씨만 */
    if (!lit) {
      this.campfireCold(ctx, sx, baseY, t, near);
      return;
    }
    const flick = 0.78 + 0.16 * Math.sin(t * 9.1) + 0.06 * Math.sin(t * 17.7);
    const glowR = 152 * flick;

    ctx.save();
    // 바닥 불빛
    ctx.globalCompositeOperation = 'lighter';
    const gl = ctx.createRadialGradient(sx, baseY - 18, 8, sx, baseY - 12, glowR);
    gl.addColorStop(0, `rgba(255,190,90,${0.42 * flick})`);
    gl.addColorStop(0.45, `rgba(255,140,50,${0.16 * flick})`);
    gl.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = gl;
    ctx.beginPath();
    ctx.ellipse(sx, baseY - 16, glowR, glowR * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    // 돌 테두리
    const stones = [[-38, -4], [-28, -8], [-14, -9.5], [1, -9.5], [15, -9], [28, -6], [37, -2]];
    for (let i = 0; i < stones.length; i++) {
      const [ox, oy] = stones[i];
      pxRect(ctx, sx + ox - 7, baseY + oy - 6, 15, 9, '#8b8f96');
      pxRect(ctx, sx + ox - 7, baseY + oy - 6, 15, 3, '#a8adb4');
      pxRect(ctx, sx + ox - 7, baseY + oy + 1, 15, 2, '#6a6e75');
    }
    // 장작 (X자)
    ctx.save();
    ctx.translate(sx, baseY - 2);
    ctx.rotate(0.32);
    pxRect(ctx, -28, -6, 56, 11, '#7a4a24');
    pxRect(ctx, -28, -6, 56, 3.6, '#a06b36');
    for (let i = 0; i < 5; i++) pxRect(ctx, -20 + i * 11, -6, 2.4, 11, '#5a3418');
    ctx.restore();
    ctx.save();
    ctx.translate(sx, baseY - 3);
    ctx.rotate(-0.3);
    pxRect(ctx, -25, -6, 50, 10, '#6b3f1e');
    pxRect(ctx, -25, -6, 50, 3.2, '#8f5c2c');
    ctx.restore();

    // 불꽃 (여러 겹)
    const fh = 46 * flick;
    const fw = 19 * flick;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,90,30,0.55)';
    ctx.beginPath();
    ctx.moveTo(sx - fw, baseY - 6);
    ctx.quadraticCurveTo(sx - fw * 0.8, baseY - fh * 0.55, sx + Math.sin(t * 6) * 3, baseY - fh - 6);
    ctx.quadraticCurveTo(sx + fw * 0.9, baseY - fh * 0.5, sx + fw, baseY - 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,190,70,0.85)';
    ctx.beginPath();
    ctx.moveTo(sx - fw * 0.62, baseY - 7);
    ctx.quadraticCurveTo(sx - fw * 0.5, baseY - fh * 0.6, sx + Math.sin(t * 8 + 1) * 2.2, baseY - fh * 0.86);
    ctx.quadraticCurveTo(sx + fw * 0.55, baseY - fh * 0.55, sx + fw * 0.62, baseY - 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,246,190,0.9)';
    ctx.beginPath();
    ctx.moveTo(sx - fw * 0.3, baseY - 8);
    ctx.quadraticCurveTo(sx - fw * 0.22, baseY - fh * 0.4, sx + Math.sin(t * 11) * 1.6, baseY - fh * 0.55);
    ctx.quadraticCurveTo(sx + fw * 0.3, baseY - fh * 0.35, sx + fw * 0.3, baseY - 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 불티
    for (let i = 0; i < 11; i++) {
      const k = (t * (0.45 + i * 0.07) + i * 0.37) % 1;
      const ex = sx + Math.sin(t * 2.2 + i * 1.9) * (8 + k * 22) * flick;
      const ey = baseY - 12 - k * (60 + (i % 3) * 18);
      ctx.globalAlpha = (1 - k) * 0.9;
      const s = 1.6 + (i % 2) * 1.2;
      pxRect(ctx, ex, ey, s, s, i % 3 === 0 ? '#fff3b0' : '#ffab4a');
    }
    ctx.globalAlpha = 1;

    // 가까이 있을 때 반짝 안내
    if (near) {
      ctx.globalAlpha = 0.55 + 0.35 * Math.sin(t * 5);
      ctx.strokeStyle = '#ffe9a6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx, baseY, 50, 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  },

  /* ============================================================
     수호 단풍나무 (bloom 1: 은은한 빛 / 2: 황금빛 개화)
     ============================================================ */
  guardianTree(ctx, x, baseY, cam, t, bloom) {
    const sx = x - cam.x;
    if (sx < -220 || sx > GAME_W + 220) return;
    const b2 = bloom >= 2;

    ctx.save();
    if (b2) {
      const gl = ctx.createRadialGradient(sx, baseY - 150, 20, sx, baseY - 130, 190);
      gl.addColorStop(0, 'rgba(255,226,140,0.38)');
      gl.addColorStop(0.5, 'rgba(255,190,90,0.14)');
      gl.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.ellipse(sx, baseY - 140, 190, 170, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const gl = ctx.createRadialGradient(sx, baseY - 130, 10, sx, baseY - 130, 110);
      gl.addColorStop(0, 'rgba(160,220,180,0.16)');
      gl.addColorStop(1, 'rgba(160,220,180,0)');
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.ellipse(sx, baseY - 130, 110, 110, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 뿌리 (외곽선)
    pxRect(ctx, sx - 48, baseY - 14, 96, 14, '#3a2412');
    pxRect(ctx, sx - 46, baseY - 12, 92, 12, '#5b3b1e');
    pxRect(ctx, sx - 32, baseY - 19, 64, 9, '#3a2412');
    pxRect(ctx, sx - 30, baseY - 18, 60, 8, '#6d4823');
    // 몸통 (외곽선 + 좌우 셀 셰이딩)
    pxRect(ctx, sx - 20, baseY - 96, 40, 86, '#3a2412');
    pxRect(ctx, sx - 16, baseY - 92, 32, 80, '#6b4423');
    pxRect(ctx, sx - 16, baseY - 92, 12, 80, '#855730');
    pxRect(ctx, sx - 15, baseY - 92, 3, 78, '#a06a3c');
    pxRect(ctx, sx + 6, baseY - 92, 10, 80, '#553318');
    for (let i = 0; i < 7; i++) {
      const yy = baseY - 18 - i * 11;
      pxRect(ctx, sx - 13, yy, 26, 2, 'rgba(40,24,10,0.4)');
    }
    // 가지 (굵은 외곽선 위에)
    pxStroke(ctx, sx - 8, baseY - 88, sx - 58, baseY - 128, 12, '#3a2412');
    pxStroke(ctx, sx + 8, baseY - 90, sx + 56, baseY - 132, 11, '#3a2412');
    pxStroke(ctx, sx, baseY - 92, sx - 6, baseY - 140, 9, '#3a2412');
    pxStroke(ctx, sx - 8, baseY - 88, sx - 58, baseY - 128, 8, '#6b4423');
    pxStroke(ctx, sx + 8, baseY - 90, sx + 56, baseY - 132, 7, '#6b4423');
    pxStroke(ctx, sx, baseY - 92, sx - 6, baseY - 140, 6, '#7a4e28');

    // 잎 덩어리 — 굵은 외곽선(전체 합집합) + 셀 셰이딩
    const clusters = [
      [-64, -134, 42], [-26, -156, 48], [18, -158, 50], [58, -136, 40],
      [-42, -108, 34], [34, -110, 36], [0, -128, 44]
    ];
    const sway = Math.sin(t * 1.1) * 2;
    const leafOutline = b2 ? '#5a1f16' : '#4a2a18';
    const centres = clusters.map((c, i) => {
      const [ox, oy, r] = c;
      return [sx + ox + sway * ((i % 3) - 1) * 0.5,
        baseY + oy + Math.sin(t * 1.4 + i) * 1.6, r];
    });
    for (const [cx, cy, r] of centres) pixelCircle(ctx, cx, cy, r + 2, leafOutline, 3);
    for (let i = 0; i < centres.length; i++) {
      const [cx, cy, r] = centres[i];
      const cols = b2
        ? ['#b8321f', '#dc5a2e', '#ef8b4f', '#ffc463']
        : ['#7f3a2c', '#9c4c36', '#b96844', '#c98a5e'];
      pixelCircle(ctx, cx, cy, r + 1, cols[1], 3);
      pixelCircle(ctx, cx - r * 0.2, cy - r * 0.18, r * 0.72, cols[2], 3);
      pixelCircle(ctx, cx - r * 0.32, cy - r * 0.34, r * 0.42, cols[3], 3);
      ctx.globalAlpha = b2 ? 0.85 : 0.4;
      pixelCircle(ctx, cx + r * 0.22, cy + r * 0.24, r * 0.4, cols[0], 3);
      ctx.globalAlpha = 1;
    }

    if (b2) {
      /* 황금빛 잎 반짝임 + 떠오르는 빛가루 */
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 16; i++) {
        const k = (t * 0.28 + i * 0.11) % 1;
        const ax = sx + Math.sin(t * 1.3 + i * 2.1) * (30 + (i % 5) * 16);
        const ay = baseY - 60 - k * 130;
        ctx.globalAlpha = (1 - k) * 0.8;
        pxRect(ctx, ax, ay, 2 + (i % 3), 2 + (i % 3), i % 3 === 0 ? '#fff6c8' : '#ffd06a');
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }

    /* 수호 등불 — 프롤로그부터 1개, 3장 클리어 뒤 2개 (개화 단계) */
    this.treeLantern(ctx, sx - 52, baseY - 130, t, b2, 0);
    if (b2) this.treeLantern(ctx, sx + 50, baseY - 134, t, true, 1.7);
    ctx.restore();
  },

  /** 나뭇가지에 매달린 작은 등불 */
  treeLantern(ctx, x, y, t, bright, ph) {
    const sway = Math.sin(t * 0.9 + (ph || 0)) * 2.4;
    const glow = bright ? 0.9 : 0.55;
    ctx.save();
    ctx.strokeStyle = 'rgba(70,46,26,0.85)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y - 10);
    ctx.lineTo(x + sway * 0.4, y);
    ctx.stroke();
    const lx = x + sway;
    const gg = ctx.createRadialGradient(lx, y + 6, 1, lx, y + 6, bright ? 30 : 18);
    gg.addColorStop(0, `rgba(255,226,150,${0.55 * glow})`);
    gg.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(lx, y + 6, bright ? 30 : 18, 0, Math.PI * 2);
    ctx.fill();
    pxRect(ctx, lx - 4, y + 1, 8, 10, bright ? '#ffd06a' : '#c08a4a');
    pxRect(ctx, lx - 2, y + 3, 4, 6, bright ? '#fff2c8' : '#e0b070');
    pxRect(ctx, lx - 5, y - 2, 10, 3, '#4a3018');
    pxRect(ctx, lx - 5, y + 11, 10, 2, '#4a3018');
    ctx.restore();
  },

  /* 4-3 — 합주에 모인 주민 실루엣 (새 초상화 없이 실루엣만) */
  silhouette(ctx, sx, baseY, s, k, t, clap) {
    if (k <= 0) return;
    const a = clamp(k, 0, 1);
    const rise = (1 - a) * 10;
    const y = baseY + rise;
    const body = 'rgba(34,24,18,0.72)';
    const rim = 'rgba(255,206,140,0.34)';
    ctx.save();
    ctx.globalAlpha = a;
    /* 그림자 */
    ctx.fillStyle = 'rgba(20,30,20,0.2)';
    ctx.beginPath();
    ctx.ellipse(sx, baseY + 1, 15 * s, 5 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    /* 다리 */
    pxRect(ctx, sx - 7 * s, y - 22 * s, 6 * s, 22 * s, body);
    pxRect(ctx, sx + 1 * s, y - 22 * s, 6 * s, 22 * s, body);
    /* 몸통 */
    pxRect(ctx, sx - 10 * s, y - 52 * s, 20 * s, 32 * s, body);
    pxRect(ctx, sx - 13 * s, y - 46 * s, 26 * s, 16 * s, body);
    /* 머리 */
    pixelCircle(ctx, sx, y - 60 * s, 8 * s, body, 2);
    /* 팔 — 박수 중이면 가슴 앞에서 오르내리고, 아니면 어깨에서 자연스럽게 내려온다 */
    const beat = clap > 0 ? Math.abs(Math.sin(t * 9.5)) : 0;
    const hy = y - 46 * s - (clap > 0 ? beat * 4 * s : 0);
    const hx = clap > 0 ? (2 + beat * 5) * s : 13 * s;
    pxStroke(ctx, sx - 9 * s, y - 46 * s, sx - hx, clap > 0 ? hy : y - 26 * s, Math.max(2.5, 4.6 * s), body);
    pxStroke(ctx, sx + 9 * s, y - 46 * s, sx + hx, clap > 0 ? hy : y - 26 * s, Math.max(2.5, 4.6 * s), body);
    if (clap > 0) {
      /* 손뼉 — 손끝에 작은 반짝임 */
      ctx.globalAlpha = a * (0.35 + beat * 0.55);
      pxRect(ctx, sx - hx - 1, hy - 1, 2.5, 2.5, '#ffe9b8');
      pxRect(ctx, sx + hx - 1, hy - 1, 2.5, 2.5, '#ffe9b8');
      ctx.globalAlpha = a;
    }
    /* 모닥불 쪽 빛을 받는 가장자리 */
    ctx.strokeStyle = rim;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(sx - 10 * s, y - 52 * s);
    ctx.lineTo(sx - 10 * s, y - 20 * s);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, y - 60 * s, 8 * s, Math.PI * 0.85, Math.PI * 1.45);
    ctx.stroke();
    ctx.restore();
  },

  /* 박수 연출 — 손 주변으로 퍼지는 짧은 호 */
  applauseFx(ctx, sx, e, k) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - k) * 0.85;
    ctx.strokeStyle = e.color || '#ffe9b8';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const r = 6 + k * 18 + i * 4;
      ctx.beginPath();
      ctx.arc(sx, e.y, r, -0.9 + i * 0.2, -0.2 + i * 0.2);
      ctx.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI / 2 + (i - 1.5) * 0.5;
      const d = 8 + k * 22;
      pxRect(ctx, sx + Math.cos(a) * d, e.y + Math.sin(a) * d, 2.4, 2.4, e.color || '#ffe9b8');
    }
    ctx.restore();
  },

  /* 연주하는 플레이어의 기타 */
  guitar(ctx, sx, sy, p, t) {
    ctx.save();
    ctx.translate(Math.round(sx), Math.round(sy - 40 + Math.sin(t * 7) * 0.8));
    ctx.scale(p.facing, 1);
    ctx.rotate(-0.28);
    // 몸통
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(0, 8, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98a4a';
    ctx.beginPath();
    ctx.ellipse(0, 7, 10.5, 8.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a4a20';
    ctx.beginPath();
    ctx.arc(0, 6, 3.4, 0, Math.PI * 2);
    ctx.fill();
    // 브리지
    pxRect(ctx, -3, 13, 6, 2, '#4a2a12');
    // 넥
    pxRect(ctx, -2.6, -22, 5.2, 22, '#7a4a24');
    pxRect(ctx, -2.6, -22, 1.8, 22, '#a06b36');
    for (let i = 0; i < 5; i++) pxRect(ctx, -2.8, -19 + i * 4, 5.6, 0.9, '#d8c9a8');
    // 헤드
    pxRect(ctx, -3.6, -27, 7.2, 6, '#5a3418');
    // 줄
    ctx.strokeStyle = 'rgba(255,246,214,0.75)';
    ctx.lineWidth = 0.7;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 1.6, -22);
      ctx.lineTo(i * 1.2, 13);
      ctx.stroke();
    }
    // 연주 빛
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 10);
    ctx.fillStyle = 'rgba(255,232,150,0.5)';
    ctx.beginPath();
    ctx.arc(0, 6, 13 + Math.sin(t * 9) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },

  /* ============================================================
     4단계 이펙트 — 음표 · 짖기 음파 · 선율 파동 · 축제
     ============================================================ */
  noteFx(ctx, sx, e, k) {
    const colors = ['#ffe06a', '#ffb45a', '#8fd8ff', '#c8a8ff'];
    const c = e.color || colors[(e.note || 0) % colors.length];
    const sway = Math.sin(k * 7 + (e.note || 0)) * 7;
    const y = e.y - k * 46;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - k) * 0.95;
    // 음표 머리
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(sx + sway, y, 4.6, 3.4, -0.35, 0, Math.PI * 2);
    ctx.fill();
    // 기둥
    pxRect(ctx, sx + sway + 3.4, y - 10, 1.8, 11, c);
    // 깃발
    ctx.beginPath();
    ctx.moveTo(sx + sway + 4.8, y - 10);
    ctx.quadraticCurveTo(sx + sway + 9, y - 7, sx + sway + 5.4, y - 3);
    ctx.lineTo(sx + sway + 5.2, y - 7);
    ctx.closePath();
    ctx.fill();
    /* 겹음표(♫) — 두 번째 머리와 연결 기둥 */
    if (e.double) {
      ctx.beginPath();
      ctx.ellipse(sx + sway + 12, y + 3, 4.2, 3.1, -0.35, 0, Math.PI * 2);
      ctx.fill();
      pxRect(ctx, sx + sway + 14.8, y - 7, 1.8, 11, c);
      pxRect(ctx, sx + sway + 4.6, y - 8.6, 12, 2, c);
    }
    ctx.restore();
  },

  barkFx(ctx, sx, e, k) {
    const a = Math.max(0, 1 - k);
    ctx.save();
    ctx.translate(sx, e.y);
    ctx.scale(e.facing < 0 ? -1 : 1, 1);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    /* 2~3중 음파 링 */
    for (let i = 0; i < 3; i++) {
      const r = 12 + k * (56 + i * 24);
      ctx.globalAlpha = a * (0.85 - i * 0.2);
      ctx.strokeStyle = i === 0 ? '#fffbe6' : (e.echo ? '#ffd76a' : '#fff6d8');
      ctx.lineWidth = (3.2 - i * 0.7) * a + 1;
      ctx.beginPath();
      ctx.arc(0, 0, r, -0.85, 0.85, false);
      ctx.stroke();
    }
    /* 작은 별·음파 스파크 */
    for (let i = 0; i < 7; i++) {
      const ang = -0.75 + i * 0.25;
      const d = 10 + k * (58 + (i % 3) * 14);
      ctx.globalAlpha = a * 0.9;
      this.starSpark(ctx, Math.cos(ang) * d, Math.sin(ang) * d, 2.6 + (i % 2) * 1.5, i % 2 ? '#fffbe6' : '#ffd06a');
    }
    /* 바깥 잔물결 */
    ctx.globalAlpha = a * 0.35;
    ctx.strokeStyle = '#ffe9a6';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 16 + k * 92, -1.0, 1.0);
    ctx.stroke();
    ctx.restore();
  },

  melodyFx(ctx, sx, e, k) {
    ctx.save();
    const c = e.color || '#ffe9a6';
    ctx.globalCompositeOperation = 'lighter';
    /* 3겹 파동 링 */
    for (let i = 0; i < 3; i++) {
      const kk = clamp(k - i * 0.1, 0, 1);
      ctx.globalAlpha = Math.max(0, (1 - kk) * (i === 0 ? 0.7 : 0.5));
      ctx.strokeStyle = i === 0 ? '#fff8e0' : c;
      ctx.lineWidth = 3.4 * (1 - kk) + 1;
      ctx.beginPath();
      ctx.arc(sx, e.y, 12 + kk * (e.radius || 150), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = Math.max(0, 1 - k) * 0.5;
    const g = ctx.createRadialGradient(sx, e.y, 4, sx, e.y, 60 + k * 90);
    g.addColorStop(0, 'rgba(255,236,170,0.55)');
    g.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, e.y, 60 + k * 90, 0, Math.PI * 2);
    ctx.fill();
    /* 링을 타고 흐르는 반짝임 */
    ctx.globalAlpha = Math.max(0, 1 - k) * 0.8;
    const rad = 12 + k * (e.radius || 150);
    for (let i = 0; i < 8; i++) {
      const ang = i * 0.9 + k * 2.4;
      this.starSpark(ctx, sx + Math.cos(ang) * rad, e.y + Math.sin(ang) * rad * 0.9, 2.2, i % 2 ? c : '#fffbe6');
    }
    ctx.restore();
  },

  confettiFx(ctx, sx, e, k) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - k) * 0.95;
    ctx.translate(sx, e.y);
    ctx.rotate((e.spin || 0) * k * 6);
    pxRect(ctx, -2.5, -2.5, 5, 5, e.color || '#ffe06a');
    ctx.restore();
  },

  melodyNoteIcon(ctx, x, y, s, color) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(s, s);
    ctx.fillStyle = color || '#ffe9a6';
    ctx.beginPath();
    ctx.ellipse(-3.6, 5, 5.4, 4, -0.35, 0, Math.PI * 2);
    ctx.fill();
    pxRect(ctx, 0.4, -10, 2, 15, color || '#ffe9a6');
    ctx.beginPath();
    ctx.moveTo(2.4, -10);
    ctx.quadraticCurveTo(9, -6.5, 4.4, -1);
    ctx.lineTo(3.4, -5.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  itemIcon(ctx, x, y, s, id) {
    const it = ITEMS[id] || {};
    const st = this.weaponStyle(id);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(s, s);
    if (it.slot === 'weapon') {
      ctx.rotate(-0.4);
      if (st.glow) {
        ctx.save();
        ctx.globalAlpha = 0.42;
        ctx.fillStyle = st.glow;
        ctx.fillRect(-7, -15, 14, 17);
        ctx.restore();
      }
      // 손잡이
      pxRect(ctx, -1.5, 3, 3, 7, st.grip);
      for (let i = 0; i < 3; i++) pxRect(ctx, -1.8, 4 + i * 2, 3.6, 0.7, 'rgba(0,0,0,0.25)');
      pxRect(ctx, -2, 9.4, 4, 1.8, st.guard);
      // 가드
      pxRect(ctx, -5.5, 0.6, 11, 2.4, st.guard);
      pxRect(ctx, -5.5, 0.6, 11, 0.8, st.guardHi);
      // 날
      const bl = st.kind === 'flame' ? 17 : st.kind === 'steel' ? 15 : st.kind === 'pearl' ? 16 : st.kind === 'star' ? 19 : 13;
      const bw = st.kind === 'flame' ? 5.2 : st.kind === 'star' ? 4.6 : 4;
      pxRect(ctx, -bw / 2, -bl, bw, bl - 1, st.blade);
      pxRect(ctx, -bw / 2, -bl, bw * 0.45, bl - 1, st.bladeHi);
      pxRect(ctx, bw * 0.12, -bl, bw * 0.36, bl - 1, st.bladeSh);
      pxRect(ctx, -bw / 2, -bl - 3, bw, 3.2, st.kind === 'flame' ? '#fff3c0' : st.bladeHi);
      if (st.kind === 'flame') {
        pxRect(ctx, -bw / 2 - 2, -bl + 4, 2, 5, '#ff8a2a');
        pxRect(ctx, bw / 2, -bl + 8, 2, 4, '#ffb347');
      }
      if (st.kind === 'steel') pxRect(ctx, -0.5, -bl + 2, 1, bl - 4, '#b9d4ea');
      if (st.kind === 'star') {
        pxRect(ctx, -0.5, -bl + 3, 1, bl - 6, '#cfe0ff');
        pxRect(ctx, -bw / 2 - 2, -bl + 5, 2, 2, '#ffffff');
        pxRect(ctx, bw / 2, -bl + 9, 2, 2, '#dfe8ff');
        pxRect(ctx, -1.4, -bl - 5, 2.8, 2.4, '#ffffff');
      }
    } else if (it.slot === 'ring') {
      /* 반지 — 금띠 고리 + 보석 */
      const band = it.icon === 'ring_star' ? '#6f7ac8' : it.icon === 'ring_pearl' ? '#7fa8c8' : '#d9a93a';
      const bandHi = it.icon === 'ring_star' ? '#cfd8ff' : it.icon === 'ring_pearl' ? '#e8fbff' : '#ffe6a0';
      const gem = it.icon === 'ring_star' ? '#eef4ff' : it.icon === 'ring_pearl' ? '#f2feff' : '#e0562f';
      pxRect(ctx, -6, 2, 12, 2.6, band);
      pxRect(ctx, -7, 4, 2.6, 4, band);
      pxRect(ctx, 4.4, 4, 2.6, 4, band);
      pxRect(ctx, -5, 8, 10, 2, bandHi);
      pxRect(ctx, -3, -5, 6, 6, gem);
      pxRect(ctx, -1.6, -6.4, 3.2, 2, '#ffffff');
      pxRect(ctx, -6, 2, 12, 0.9, bandHi);
    } else if (it.slot === 'cape') {
      /* 망토 — 고정 핀 + 천 */
      const cloth = it.icon === 'cape_tide' ? '#2f6a78' : it.icon === 'cape_guardian' ? '#3f7a5a' : '#6f8f5a';
      const clothHi = it.icon === 'cape_tide' ? '#8fe3dc' : it.icon === 'cape_guardian' ? '#8fe0a8' : '#a8c890';
      pxRect(ctx, -7, -10, 14, 3, '#c9a24a');
      pxRect(ctx, -7, -10, 14, 1, '#ffe6a0');
      pxRect(ctx, -8, -7, 16, 11, cloth);
      pxRect(ctx, -6, -7, 4, 11, clothHi);
      pxRect(ctx, -8, 4, 16, 2.4, 'rgba(0,0,0,0.28)');
      pxRect(ctx, -5, -4, 1.6, 1.6, '#ffffff');
    } else if (it.icon === 'hat_maple') {
      pxRect(ctx, -10, -1, 20, 4.4, '#a82f22');
      pxRect(ctx, -10, -1, 20, 1.6, '#e0562f');
      pxRect(ctx, -6, -8, 4, 7, '#c8402c');
      pxRect(ctx, 2, -8, 4, 7, '#c8402c');
      pxRect(ctx, -2, -10, 4, 9, '#d24a2e');
      pxRect(ctx, -2, -10, 2, 3, '#f0714a');
      pxRect(ctx, -1, -1, 2, 3, '#7d4a1e');
    } else if (it.icon === 'hat_mushroom') {
      pxRect(ctx, -11, -3, 22, 4.4, '#8f4410');
      pxRect(ctx, -10, -10, 20, 7, '#e07a2a');
      pxRect(ctx, -8, -11, 16, 3, '#f29a44');
      pxRect(ctx, -7, -8, 3, 2.2, '#fff4dd');
      pxRect(ctx, 3, -6, 2.6, 2.2, '#fff4dd');
      pxRect(ctx, -2, -9, 2.2, 2, '#fff4dd');
      pxRect(ctx, -5, 1.2, 10, 3, '#f6e3b8');
    } else if (it.icon === 'hat_crown') {
      pxRect(ctx, -10, -3, 20, 5.4, '#e2b03a');
      pxRect(ctx, -10, -3, 20, 1.6, '#ffe27a');
      pxRect(ctx, -10, -9, 3.4, 6, '#f2c53c');
      pxRect(ctx, -1.7, -11, 3.4, 8, '#f2c53c');
      pxRect(ctx, 6.6, -9, 3.4, 6, '#f2c53c');
      pxRect(ctx, -6.4, -1, 2.2, 2.2, '#ff5a6e');
      pxRect(ctx, 2.8, -1, 2.2, 2.2, '#5cd0ff');
      pxRect(ctx, -0.9, -0.6, 1.8, 1.8, '#8bff9e');
    } else if (it.icon === 'hat_star') {
      pxRect(ctx, -10.5, -3, 21, 5.2, '#6f7ac8');
      pxRect(ctx, -10.5, -3, 21, 1.6, '#c8d4ff');
      pxRect(ctx, -9, -9.4, 3.2, 6.4, '#dfe8ff');
      pxRect(ctx, -1.6, -11.6, 3.2, 8.6, '#eef4ff');
      pxRect(ctx, 5.8, -9.4, 3.2, 6.4, '#dfe8ff');
      pxRect(ctx, -6, -1, 2.2, 2.2, '#ffffff');
      pxRect(ctx, 3.4, -1, 2.2, 2.2, '#cfe4ff');
      pxRect(ctx, -1, -0.6, 2, 2, '#ffffff');
      pxRect(ctx, 8.4, -6.2, 1.4, 1.4, '#ffffff');
    } else if (it.icon === 'hat_guardian') {
      pxRect(ctx, -11, 1, 22, 4, '#1f4e4a');
      pxRect(ctx, -9.5, -7, 19, 8, '#2f7a6e');
      pxRect(ctx, -8, -8.6, 16, 3, '#43a08e');
      pxRect(ctx, -6, -7.4, 12, 1.4, '#6fcbb4');
      pxRect(ctx, -6.6, -12.4, 4.2, 4.6, '#c8402c');
      pxRect(ctx, 2.6, -12, 4.2, 4.4, '#c8402c');
      pxRect(ctx, -1.4, -13.4, 3.4, 5, '#e0562f');
      pxRect(ctx, -1.4, 0.4, 3, 3, '#ffffff');
    }
    ctx.restore();
  },

  /* ============================================================
     재료 아이콘 (픽셀)
     ============================================================ */
  matIcon(ctx, x, y, s, id) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(s, s);
    switch (id) {
      case 'herb':
        pxRect(ctx, -1, -2, 2, 12, '#3f8f45');
        pxRect(ctx, -8, -9, 7, 4, '#8fe08a');
        pxRect(ctx, -10, -6, 8, 3, '#6fce6a');
        pxRect(ctx, 1, -11, 8, 4, '#8fe08a');
        pxRect(ctx, 2, -7, 7, 3, '#5bb85c');
        pxRect(ctx, -4, -14, 8, 5, '#a8f09a');
        pxRect(ctx, -2, -15, 3, 3, '#d8ffc8');
        break;
      case 'maple_berry':
        pxRect(ctx, -1.5, -2, 3, 12, '#7a4a24');
        pxRect(ctx, -7, -10, 6, 3, '#3f9a52');
        pxRect(ctx, 2, -12, 6, 3, '#59bf74');
        for (const [bx, by] of [[-7, -5], [-1, -8], [4, -4], [-3, 1]]) {
          pxRect(ctx, bx, by, 5, 5, '#e2462e');
          pxRect(ctx, bx + 1, by + 1, 2, 2, '#ff8a6a');
        }
        break;
      case 'slime_gel':
        pxRect(ctx, -6, -4, 12, 9, '#5fc84a');
        pxRect(ctx, -8, 0, 16, 6, '#7fe07a');
        pxRect(ctx, -5, -6, 10, 4, '#9ef07a');
        pxRect(ctx, -4, -3, 3, 3, '#e0ffcc');
        pxRect(ctx, 2, 2, 2, 2, '#4ba838');
        break;
      case 'mush_cap':
        pxRect(ctx, -8, -2, 16, 8, '#e07a2a');
        pxRect(ctx, -6, -6, 12, 5, '#f29a44');
        pxRect(ctx, -3, 5, 6, 5, '#f6e3b8');
        pxRect(ctx, -5, -3, 3, 2.4, '#fff4dd');
        pxRect(ctx, 2, -5, 2.6, 2.4, '#fff4dd');
        pxRect(ctx, 0, 0, 2.4, 2, '#fff4dd');
        break;
      case 'ribbon':
        pxRect(ctx, -9, -5, 7, 7, '#e83a5a');
        pxRect(ctx, 2, -5, 7, 7, '#e83a5a');
        pxRect(ctx, -3, -3, 6, 6, '#ff6f8a');
        pxRect(ctx, -7, -3, 4, 2, '#ff9ab0');
        pxRect(ctx, 3, -3, 4, 2, '#ff9ab0');
        pxRect(ctx, -2, 3, 2, 5, '#c22a44');
        pxRect(ctx, 1, 3, 2, 5, '#c22a44');
        break;
      case 'carp':
      case 'rainbow_trout':
      case 'golden_carp': {
        const gold = id === 'golden_carp', trout = id === 'rainbow_trout';
        const body = gold ? '#ffd24a' : trout ? '#a8e0f8' : '#c9b884';
        const dark = gold ? '#c99a12' : trout ? '#5aa8cc' : '#8f7f4c';
        ctx.save();
        ctx.rotate(-0.25);
        ctx.fillStyle = body;
        ctx.beginPath(); ctx.ellipse(0, 0, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = dark;
        ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-16, -5); ctx.lineTo(-16, 5); ctx.closePath(); ctx.fill();
        pxRect(ctx, 2, -4.5, 2, 2, '#1c2233');
        pxRect(ctx, 3, -4, 1, 1, '#ffffff');
        if (trout) {
          pxRect(ctx, -6, -5, 9, 2, '#ff9ad5');
          pxRect(ctx, -4, 2, 8, 2, '#ffe06a');
        }
        if (gold) {
          pxRect(ctx, -4, -4, 8, 2, '#fff3b0');
          pxRect(ctx, 6, -8, 2.4, 2.4, '#fffbe0');
        }
        ctx.restore();
        break;
      }
      case 'pearl':
        pixelCircle(ctx, 0, 0, 8, '#cfeef8');
        pixelCircle(ctx, 0, 0, 6, '#eefcff');
        pxRect(ctx, -4, -4, 3, 3, '#ffffff');
        pxRect(ctx, 2, 1, 2, 2, '#d8f4ff');
        pxRect(ctx, 8, -7, 2, 2, '#ffffff');
        pxRect(ctx, -10, 3, 2, 2, '#ffffff');
        break;
      case 'star_shard': {
        // 별빛 조각 — 각진 파편 + 반짝임
        ctx.save();
        ctx.rotate(-0.2);
        pxRect(ctx, -5, -8, 10, 14, '#5f6ab0');
        pxRect(ctx, -4, -7, 8, 12, '#b6c8ff');
        pxRect(ctx, -2.6, -6, 4, 9, '#e8f0ff');
        pxRect(ctx, 1.4, -4, 2, 6, '#8fa4e0');
        pxRect(ctx, -4, 4, 8, 2, '#4a5290');
        ctx.restore();
        pxRect(ctx, 7, -8, 1.6, 5, '#ffffff');
        pxRect(ctx, 5.3, -6.2, 5, 1.6, '#ffffff');
        pxRect(ctx, -10, -3, 1.2, 3.6, '#dfe8ff');
        break;
      }
      default:
        pxRect(ctx, -6, -6, 12, 12, '#cccccc');
        break;
    }
    ctx.restore();
  },

  /* ============================================================
     낚시터 — 연못 + 나무 부두
     ============================================================ */
  pond(ctx, map, cam, t, fishState) {
    const f = map.fishing;
    if (!f) return;
    const gy = map.groundY;
    const x0 = f.waterX - cam.x;
    const w = f.waterW;
    if (x0 > GAME_W + 40 || x0 + w < -40) return;
    const top = gy - 78;
    const bottom = gy + 22;

    // 물
    const wg = ctx.createLinearGradient(0, top, 0, bottom);
    wg.addColorStop(0, '#8fe4f0');
    wg.addColorStop(0.18, '#54b6dc');
    wg.addColorStop(0.62, '#2b7bab');
    wg.addColorStop(1, '#1b4f78');
    ctx.fillStyle = wg;
    ctx.fillRect(x0, top, w, bottom - top);

    // 수면 반짝임
    ctx.save();
    for (let i = 0; i < 10; i++) {
      ctx.globalAlpha = 0.1 + 0.12 * Math.abs(Math.sin(t * 1.6 + i));
      const wx = x0 + ((i * 73 + t * 12) % w);
      pxRect(ctx, wx, top + 6 + (i % 4) * 7, 18 + (i % 3) * 8, 2, '#dffcff');
    }
    ctx.restore();

    // 물결 테두리
    ctx.save();
    ctx.globalAlpha = 0.55;
    for (let k = 0; k < Math.ceil(w / 22); k++) {
      const off = Math.sin(t * 1.8 + k * 0.6) * 2;
      pxRect(ctx, x0 + k * 22, top + off, 14, 2, '#c8f6ff');
    }
    ctx.restore();

    // 물속 그림자 물고기
    for (let i = 0; i < 3; i++) {
      const ph = t * 0.5 + i * 2.1;
      const fx = x0 + 60 + ((i * 130 + Math.sin(ph) * 40 + t * 9) % Math.max(20, w - 120));
      const fy = top + 22 + i * 11 + Math.sin(ph * 1.7) * 3;
      ctx.save();
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = '#0d3550';
      ctx.beginPath(); ctx.ellipse(fx, fy, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(fx - 9, fy); ctx.lineTo(fx - 16, fy - 4); ctx.lineTo(fx - 16, fy + 4);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // 연잎 / 수초
    for (let i = 0; i < 4; i++) {
      const lx = x0 + 40 + i * (w / 4.4);
      const ly = top + 16 + (i % 2) * 11 + Math.sin(t * 1.2 + i) * 1.5;
      ctx.save();
      ctx.fillStyle = '#3f9a5c';
      ctx.beginPath(); ctx.ellipse(lx, ly, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#59bf74';
      ctx.beginPath(); ctx.ellipse(lx - 2, ly - 1, 7, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 먼 둑 (연못 너머 진다 + 갈대)
    pxRect(ctx, x0 - 4, top - 12, w + 8, 14, map.grassDark || '#3f9448');
    pxRect(ctx, x0 - 4, top - 12, w + 8, 6, map.grass || '#5cc063');
    pxRect(ctx, x0 - 4, top - 14, w + 8, 3, map.grassHi || '#7cd472');
    for (let i = 0; i < Math.floor(w / 46); i++) {
      const rx = x0 + 16 + i * 46 + Math.sin(t * 1.4 + i) * 2;
      const rh = 12 + (i % 3) * 5;
      pxRect(ctx, rx, top - 12 - rh, 2.4, rh, '#4f9c53');
      pxRect(ctx, rx - 1, top - 12 - rh, 4, 3, '#7a5a34');
      if (i % 2 === 0) pxRect(ctx, rx + 4, top - 14 - rh * 0.8, 2, rh * 0.8, '#4f9c53');
    }
    // 좌우 돌 둑
    for (let i = 0; i < 7; i++) {
      const hy = top + i * 15;
      if (hy > bottom) break;
      pxRect(ctx, x0 - 18, hy, 20, 16, i % 2 ? '#7c8b99' : '#67757f');
      pxRect(ctx, x0 - 18, hy, 20, 4, '#94a6b3');
      pxRect(ctx, x0 + w - 2, hy, 20, 16, i % 2 ? '#67757f' : '#7c8b99');
      pxRect(ctx, x0 + w - 2, hy, 20, 4, '#94a6b3');
    }

    // 나무 부두 (판자)
    const deckY = gy - 3;
    pxRect(ctx, x0 - 12, deckY, w + 24, 13, '#6f4a24');
    for (let px = x0 - 12; px < x0 + w + 12; px += 26) {
      pxRect(ctx, px, deckY, 22, 12, '#b8834a');
      pxRect(ctx, px, deckY, 22, 2.6, '#d7a469');
      pxRect(ctx, px, deckY + 9, 22, 3, '#8f5d2f');
    }
    // 부두 아래 물그림자
    ctx.save();
    ctx.globalAlpha = 0.22;
    pxRect(ctx, x0 - 12, deckY + 13, w + 24, 5, '#0d3550');
    ctx.restore();
    // 부두 좌우 말뚝
    for (const bx of [x0 - 10, x0 + w + 2]) {
      pxRect(ctx, bx, deckY - 26, 8, 30, '#8f5d2f');
      pxRect(ctx, bx, deckY - 26, 3, 30, '#b8834a');
      pxRect(ctx, bx - 1, deckY - 29, 10, 4, '#6f4a24');
    }

    // 안내판
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `bold 11px ${FONT}`;
    const label = (fishState && fishState !== 'idle') ? '낚시 중…' : 'F / 클릭 낚시';
    const tw = ctx.measureText(label).width + 18;
    const signY = top - 42;
    pxRect(ctx, x0 + w / 2 - tw / 2, signY, tw, 20, 'rgba(24,40,52,0.78)');
    pxRect(ctx, x0 + w / 2 - tw / 2, signY, tw, 2, 'rgba(150,240,255,0.9)');
    ctx.fillStyle = '#dff7ff';
    ctx.fillText(label, x0 + w / 2, signY + 15);
    ctx.restore();
  },

  /* ============================================================
     채집 포인트 (약초 / 단풍 열매)
     ============================================================ */
  gatherNode(ctx, g, cam, t) {
    const sx = g.x - cam.x;
    if (sx < -50 || sx > GAME_W + 50) return;
    const baseY = g.y;
    if (!g.ready) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      pxRect(ctx, sx - 10, baseY - 4, 20, 4, '#7a5a34');
      pxRect(ctx, sx - 6, baseY - 7, 12, 3, '#8f6a3c');
      ctx.restore();
      const k = 1 - clamp((g.timer || 0) / (g.respawn || 24), 0, 1);
      pxRect(ctx, sx - 11, baseY - 16, 22, 4, 'rgba(10,20,16,0.45)');
      pxRect(ctx, sx - 10, baseY - 15, 20 * k, 2.4, '#8fdc7a');
      return;
    }
    const bob = Math.sin(t * 2.2 + sx * 0.05) * 1.5;
    ctx.save();
    ctx.translate(sx, baseY + bob);
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#12200f';
    ctx.beginPath(); ctx.ellipse(0, 1, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    if (g.kind === 'herb') {
      pxRect(ctx, -1.5, -16, 3, 16, '#3f8f45');
      pxRect(ctx, -7, -12, 6, 3, '#6fce6a');
      pxRect(ctx, -9, -16, 5, 3, '#8fe08a');
      pxRect(ctx, 2, -10, 7, 3, '#5bb85c');
      pxRect(ctx, 3, -15, 6, 3, '#8fe08a');
      pxRect(ctx, -4, -19, 5, 4, '#a8f09a');
      pxRect(ctx, 1, -20, 4, 4, '#a8f09a');
    } else {
      pxRect(ctx, -3, -14, 6, 14, '#7a4a24');
      pxRect(ctx, -3, -14, 2, 14, '#9c6432');
      pxRect(ctx, -12, -22, 24, 11, '#2f7d44');
      pxRect(ctx, -9, -26, 18, 6, '#3f9a52');
      pxRect(ctx, -10, -23, 20, 3, '#59bf74');
      for (const [bx, by] of [[-7, -20], [0, -18], [6, -19], [-3, -23], [4, -24]]) {
        pxRect(ctx, bx, by, 3.4, 3.4, '#e2462e');
        pxRect(ctx, bx + 0.8, by + 0.6, 1.4, 1.4, '#ff8a6a');
      }
    }
    for (let i = 0; i < 4; i++) {
      const a = t * 1.8 + i * 1.6;
      ctx.globalAlpha = 0.3 + 0.55 * Math.abs(Math.sin(t * 3 + i));
      pxRect(ctx, Math.cos(a) * 14, -12 + Math.sin(a * 1.4) * 9, 2.6, 2.6, '#f4ffd8');
    }
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.textAlign = 'center';
    ctx.font = `bold 10px ${FONT}`;
    const nm = (MATERIALS[g.kind] && MATERIALS[g.kind].name) || '채집';
    const tw2 = ctx.measureText(nm).width + 12;
    ctx.fillStyle = 'rgba(20,34,24,0.6)';
    ctx.fillRect(sx - tw2 / 2, baseY - 46, tw2, 15);
    ctx.fillStyle = '#dfffe0';
    ctx.fillText(nm, sx, baseY - 35);
    ctx.restore();
  },

  /* ============================================================
     마을 요리솥 / 제작대
     ============================================================ */
  cauldron(ctx, x, baseY, cam, t) {
    const sx = x - cam.x;
    if (sx < -120 || sx > GAME_W + 120) return;
    const img = TileArt.prop('cauldron');
    if (img) {
      ctx.save();
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = '#1a2a18';
      ctx.beginPath(); ctx.ellipse(sx, baseY + 1, 40, 8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.drawImage(img, Math.round(sx - img.width / 2), Math.round(baseY - 94));
      /* 화덕 불길 */
      for (let i = 0; i < 4; i++) {
        const f = Math.abs(Math.sin(t * 6 + i * 1.7));
        pxRect(ctx, sx - 14 + i * 8, baseY - 12 - f * 9, 3, 8 + f * 6, i % 2 ? '#ff8a2a' : '#ffc63a');
      }
      /* 김이 오르는 솥 */
      for (let i = 0; i < 3; i++) {
        const a = (t * 0.8 + i * 0.33) % 1;
        ctx.globalAlpha = 0.55 * (1 - a);
        pixelCircle(ctx, sx - 9 + i * 10 + Math.sin(t * 2 + i) * 2, baseY - 58 - a * 26, 3 + a * 5, '#fff0d0');
        ctx.globalAlpha = 1;
      }
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = `bold 10px ${FONT}`;
      const label = '제작 · 요리  (K)';
      const tw = ctx.measureText(label).width + 14;
      pxRect(ctx, sx - tw / 2, baseY - 112, tw, 16, 'rgba(40,26,14,0.72)');
      ctx.fillStyle = '#ffe9b8';
      ctx.fillText(label, sx, baseY - 100);
      ctx.restore();
      for (let i = 0; i < 3; i++) {
        ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 3.4 + i * 2));
        pxRect(ctx, sx - 30 + i * 30, baseY - 62 - Math.sin(t * 2 + i) * 6, 2.4, 2.4, '#ffe9a8');
      }
      ctx.globalAlpha = 1;
      return;
    }
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = '#1a2a18';
    ctx.beginPath(); ctx.ellipse(sx, baseY + 1, 34, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // 화덕 돌
    for (let i = 0; i < 5; i++) {
      pxRect(ctx, sx - 24 + i * 11, baseY - 8, 12, 8, i % 2 ? '#7c8b99' : '#67757f');
    }
    // 장작 + 불
    pxRect(ctx, sx - 16, baseY - 14, 32, 6, '#6b4a2a');
    pxRect(ctx, sx - 12, baseY - 16, 26, 4, '#8a6238');
    for (let i = 0; i < 4; i++) {
      const f = Math.abs(Math.sin(t * 6 + i * 1.7));
      pxRect(ctx, sx - 10 + i * 6, baseY - 22 - f * 8, 4, 8 + f * 6, i % 2 ? '#ff8a2a' : '#ffc63a');
    }
    // 가마솥
    ctx.fillStyle = '#3a4048';
    ctx.beginPath();
    ctx.ellipse(sx, baseY - 34, 26, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    pxRect(ctx, sx - 26, baseY - 50, 52, 12, '#4b5560');
    pxRect(ctx, sx - 26, baseY - 50, 52, 3, '#6c7885');
    pxRect(ctx, sx - 24, baseY - 38, 48, 4, '#2a3038');
    // 내용물
    const bub = Math.sin(t * 3) * 0.5 + 0.5;
    pxRect(ctx, sx - 21, baseY - 52, 42, 4, '#c9772a');
    pxRect(ctx, sx - 18, baseY - 53, 36, 3, '#e8a24a');
    for (let i = 0; i < 3; i++) {
      const a = (t * 0.8 + i * 0.33) % 1;
      ctx.globalAlpha = 0.55 * (1 - a);
      pixelCircle(ctx, sx - 10 + i * 10 + Math.sin(t * 2 + i) * 2, baseY - 56 - a * 26, 3 + a * 5, '#fff0d0');
      ctx.globalAlpha = 1;
    }
    pxRect(ctx, sx - 34, baseY - 44, 8, 4, '#3a4048');
    pxRect(ctx, sx + 26, baseY - 44, 8, 4, '#3a4048');
    // 국자
    pxRect(ctx, sx + 22, baseY - 66, 3, 26, '#8a6238');
    pxRect(ctx, sx + 19, baseY - 42, 9, 5, '#b0b8c0');
    // 안내판
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `bold 10px ${FONT}`;
    const label = '제작 · 요리  (K)';
    const tw = ctx.measureText(label).width + 14;
    pxRect(ctx, sx - tw / 2, baseY - 88, tw, 16, 'rgba(40,26,14,0.72)');
    ctx.fillStyle = '#ffe9b8';
    ctx.fillText(label, sx, baseY - 76);
    ctx.restore();
    // 반짝임
    ctx.save();
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 3.4 + i * 2));
      pxRect(ctx, sx - 30 + i * 30, baseY - 60 - Math.sin(t * 2 + i) * 6, 2.4, 2.4, '#ffe9a8');
    }
    ctx.restore();
  },

  /* ============================================================
     지면 강타 파동
     ============================================================ */
  shock(ctx, hz, sx, t) {
    const k = clamp(hz.life / hz.maxLife, 0, 1);
    const wob = Math.sin(t * 22 + hz.x * 0.1);
    const h = 26 + 10 * Math.abs(wob);
    ctx.save();
    // 뒤따르는 먼지
    ctx.globalAlpha = 0.18 + 0.1 * k;
    ctx.fillStyle = '#e0d0b0';
    ctx.beginPath();
    ctx.ellipse(sx - 30 * hz.dir, hz.y - 5, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    // 파동 삼각
    ctx.globalAlpha = 0.55 + 0.35 * k;
    ctx.fillStyle = '#b87a3e';
    ctx.beginPath();
    ctx.moveTo(sx - 26 * hz.dir, hz.y);
    ctx.lineTo(sx - 4 * hz.dir, hz.y - h);
    ctx.lineTo(sx + 22 * hz.dir, hz.y);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#e8b070';
    ctx.beginPath();
    ctx.moveTo(sx - 16 * hz.dir, hz.y);
    ctx.lineTo(sx - 2 * hz.dir, hz.y - h * 0.72);
    ctx.lineTo(sx + 12 * hz.dir, hz.y);
    ctx.closePath();
    ctx.fill();
    // 바위 / 토사 조각
    ctx.globalAlpha = 0.95;
    pxRect(ctx, sx - 3, hz.y - h - 8, 7, 9, '#7a5c3c');
    pxRect(ctx, sx - 2, hz.y - h - 8, 4, 4, '#a8845a');
    pxRect(ctx, sx + 8 * hz.dir, hz.y - 14, 5, 6, '#6b5133');
    // 빛나는 끝
    ctx.globalAlpha = 0.85;
    pxRect(ctx, sx - 2, hz.y - h - 12, 4, 5, '#ffe9a8');
    ctx.restore();
  },

  /* ============================================================
     5단계 — 투사체(⭐별빛 탄) · 장판 · 플레이어 화살
     ============================================================ */
  hazard(ctx, hz, sx, t) {
    if (hz.kind === 'shock') { this.shock(ctx, hz, sx, t); return; }
    if (hz.kind === 'bolt') {
      const wob = Math.sin(t * 12 + hz.x * 0.1) * 2;
      /* 톱니 탄 — 시계탑 보스·태엽 인형의 금속 톱니 */
      if (hz.style === 'gear') {
        ctx.save();
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = hz.color || '#ffd06a';
        for (let i = 0; i < 3; i++) {
          pxRect(ctx, sx - hz.vx * 0.012 * i - hz.r * 0.35, hz.y - hz.r * 0.35 - hz.vy * 0.012 * i + wob, hz.r * 0.7, hz.r * 0.7, hz.color || '#ffd06a');
        }
        ctx.globalAlpha = 1;
        ctx.translate(sx, hz.y);
        ctx.rotate(t * 7);
        const r = hz.r;
        ctx.fillStyle = '#e8b45a';
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI / 4) * i;
          ctx.save(); ctx.rotate(a);
          ctx.fillRect(-r * 0.18, -r * 1.15, r * 0.36, r * 0.45);
          ctx.restore();
        }
        ctx.beginPath(); ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff2c0';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8a6a2a';
        ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        return;
      }
      ctx.save();
      // 잔상
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = hz.color || '#bff2ff';
      for (let i = 1; i <= 3; i++) {
        pxRect(ctx, sx - hz.vx * 0.012 * i - hz.r * 0.4, hz.y - hz.r * 0.4 - hz.vy * 0.012 * i + wob, hz.r * 0.8, hz.r * 0.8, hz.color || '#bff2ff');
      }
      ctx.globalAlpha = 0.9;
      ctx.translate(sx, hz.y);
      ctx.rotate(t * 4);
      // 별 모양 탄
      const r = hz.r;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI / 5) * i - Math.PI / 2;
        const rr = i % 2 ? r * 0.45 : r;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = hz.color || '#bff2ff';
      ctx.globalAlpha = 0.55;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }
    if (hz.kind === 'zone') {
      const gy = hz.y;
      const isBoss = hz.owner !== 'player';
      ctx.save();
      if (hz.timer > 0) {
        // 예고 — 채워지는 원 + 경계선
        const p = 1 - clamp(hz.timer / Math.max(0.001, hz.maxLife - 0.5), 0, 1);
        ctx.globalAlpha = 0.22 + 0.28 * Math.abs(Math.sin(t * 9));
        ctx.fillStyle = isBoss ? 'rgba(180,140,255,0.55)' : 'rgba(140,220,255,0.5)';
        ctx.beginPath();
        ctx.ellipse(sx, gy, hz.r, hz.r * 0.34, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = isBoss ? '#c8a8ff' : '#8fe8ff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(sx, gy, hz.r, hz.r * 0.34, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.ellipse(sx, gy, hz.r * clamp(p, 0, 1), hz.r * 0.34 * clamp(p, 0, 1), 0, 0, Math.PI * 2);
        ctx.stroke();
        // 떨어지는 별
        const fall = 1 - clamp(hz.timer / Math.max(0.001, hz.maxLife - 0.5), 0, 1);
        ctx.globalAlpha = 0.9;
        pxRect(ctx, sx - 2, gy - 150 * (1 - fall) - 14, 4, 10, '#ffffff');
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(sx, gy - 150 * (1 - fall), 4, 0, Math.PI * 2); ctx.fill();
      } else {
        const a = clamp(hz.life / 0.5, 0, 1);
        ctx.globalAlpha = a * 0.9;
        const g = ctx.createRadialGradient(sx, gy - 16, 4, sx, gy - 16, hz.r * 1.2);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.45, isBoss ? 'rgba(200,168,255,0.75)' : 'rgba(150,230,255,0.7)');
        g.addColorStop(1, 'rgba(120,140,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(sx, gy - 16, hz.r * 1.2, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = a;
        pxRect(ctx, sx - hz.r * 0.8, gy - 40, hz.r * 1.6, 5, 'rgba(255,255,255,0.7)');
      }
      ctx.restore();
    }
  },

  /* v45 — 적 탄·장판이 스킬 이펙트에 묻히지 않도록 맨 위에 한 번 더 그리는 판독용 윤곽 */
  hazardOverlay(ctx, hz, sx, t) {
    if (!hz) return;
    if (hz.kind === 'zone') {
      const isBoss = hz.owner !== 'player';
      if (hz.timer <= 0) return;
      const p = 1 - clamp(hz.timer / Math.max(0.001, hz.maxLife - 0.5), 0, 1);
      ctx.save();
      /* 밝은 경계 — 어떤 이펙트 위에서도 장판의 크기가 읽힌다 */
      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = isBoss ? '#ffd8e8' : '#e6fbff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(sx, hz.y, hz.r, hz.r * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
      /* 바로 안쪽의 어두운 선 — 밝은 바닥에서도 테두리가 살아난다 */
      ctx.globalAlpha = 0.65;
      ctx.strokeStyle = 'rgba(16,6,14,0.85)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(sx, hz.y, hz.r - 1.6, hz.r * 0.34 - 1, 0, 0, Math.PI * 2);
      ctx.stroke();
      /* 채워지는 진행 원 */
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = isBoss ? '#e46a9a' : '#7fe8ff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(sx, hz.y, hz.r * clamp(p, 0.02, 1), hz.r * 0.34 * clamp(p, 0.02, 1), 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }
    if (hz.kind === 'bolt') {
      /* 탄의 중심은 흰 점, 테두리는 어둡게 — 밝은 이펙트 속에서도 탄이 보인다 */
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = 'rgba(24,6,16,0.75)';
      ctx.beginPath(); ctx.arc(sx, hz.y, hz.r * 0.92, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(sx, hz.y, hz.r * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return;
    }
    if (hz.kind === 'shock') {
      ctx.save();
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = 'rgba(255,238,246,0.9)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx, hz.y - 8, 18, 22, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  },

  /* 플레이어 화살 */
  shot(ctx, s, sx, t) {
    ctx.save();
    ctx.translate(sx, s.y);
    ctx.scale(s.facing || 1, 1);
    if (s.kind === 'bolt') {
      const radius = s.big ? 11 : 7;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.7;
      const trail = ctx.createLinearGradient(-38, 0, 2, 0);
      trail.addColorStop(0, 'rgba(156,101,255,0)');
      trail.addColorStop(0.55, s.big ? 'rgba(190,142,255,0.55)' : 'rgba(190,142,255,0.36)');
      trail.addColorStop(1, 'rgba(238,218,255,0.82)');
      ctx.fillStyle = trail;
      ctx.beginPath();
      ctx.moveTo(-38, -radius * 0.5);
      ctx.lineTo(2, -radius * 0.78);
      ctx.lineTo(2, radius * 0.78);
      ctx.lineTo(-38, radius * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = '#c89bff';
      ctx.shadowBlur = s.big ? 22 : 15;
      const orb = ctx.createRadialGradient(-radius * 0.3, -radius * 0.35, 1, 0, 0, radius * 1.6);
      orb.addColorStop(0, '#ffffff');
      orb.addColorStop(0.28, '#eedcff');
      orb.addColorStop(0.68, s.big ? '#b77aff' : '#a96bf2');
      orb.addColorStop(1, 'rgba(120,66,205,0.12)');
      ctx.fillStyle = orb;
      ctx.beginPath();
      ctx.arc(0, 0, radius * (1 + 0.08 * Math.sin(t * 20)), 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 0.88;
      ctx.strokeStyle = '#f8edff';
      ctx.lineWidth = s.big ? 1.8 : 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      return;
    }
    // 잔상 — 직업 화살은 연둣빛 궤적, 관통 화살은 긴 금빛 빛줄기
    const trailCol = s.attr === 'arrow' ? '#bfffe0' : (s.big ? '#ffe06a' : '#dfe8ff');
    const trailLen = s.big ? 76 : (s.attr === 'arrow' ? 44 : 30);
    ctx.globalCompositeOperation = 'lighter';
    const tg = ctx.createLinearGradient(-trailLen, 0, 4, 0);
    tg.addColorStop(0, rgbaOf(trailCol, 0));
    tg.addColorStop(0.65, rgbaOf(trailCol, s.big ? 0.45 : 0.3));
    tg.addColorStop(1, rgbaOf(trailCol, 0.8));
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = tg;
    ctx.fillRect(-trailLen, s.big ? -4.4 : -2.6, trailLen + 6, s.big ? 8.8 : 5.2);
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = trailCol;
    for (let i = 1; i <= 3; i++) ctx.fillRect(-4 - i * (s.big ? 20 : 12), -2 + i * 0.6, 14, 4);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    // 화살대
    ctx.fillStyle = s.big ? '#ffe9a0' : '#e8d8b0';
    ctx.fillRect(-16, -1.6, s.big ? 30 : 22, 3.2);
    // 촉
    ctx.fillStyle = s.big ? '#ffffff' : '#cfe0ff';
    ctx.beginPath();
    if (s.big) {
      ctx.moveTo(22, 0); ctx.lineTo(10, -6); ctx.lineTo(10, 6);
    } else {
      ctx.moveTo(14, 0); ctx.lineTo(6, -4.4); ctx.lineTo(6, 4.4);
    }
    ctx.closePath(); ctx.fill();
    // 깃
    ctx.fillStyle = s.big ? '#ffb45a' : '#9ef0b8';
    ctx.fillRect(-16, -5, 6, 3.2);
    ctx.fillRect(-16, 1.8, 6, 3.2);
    if (s.big) {
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 18);
      ctx.fillStyle = '#ffe06a';
      ctx.fillRect(-20, -3.4, 36, 6.8);
    }
    ctx.restore();
  },

  /* ============================================================
     13단계 — 스킬 이펙트 고도화 (다층 연출)
       전직 스킬 R·T 6종 · 기타 선율 · 은동이 짖기 · 속성 타격
     ============================================================ */
  /* 여러 겹으로 겹치는 검기 아크 — 회전베기 */
  bladeArcFx(ctx, sx, e, k) {
    const col = e.color || '#ffcf6a';
    const sweep = e.sweep || 2.35;
    const r = (e.r || 84) * (0.58 + k * 0.58);
    const a0 = -(sweep / 2) + k * 1.15;
    const fade = Math.max(0, 1 - k);
    ctx.save();
    ctx.translate(sx, e.y);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const rr = r - i * 9;
      ctx.globalAlpha = fade * (0.72 - i * 0.18);
      ctx.strokeStyle = i === 0 ? '#fff8e0' : col;
      ctx.lineWidth = (11 - i * 3.4) * fade + 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rr, rr * 0.66, 0, a0 + i * 0.12, a0 + sweep + i * 0.12);
      ctx.stroke();
    }
    /* 아크 끝의 금빛 파편 */
    ctx.globalAlpha = fade * 0.9;
    for (let i = 0; i < 5; i++) {
      const ang = a0 + sweep + (i - 2) * 0.09;
      pxRect(ctx, Math.cos(ang) * r * 0.92, Math.sin(ang) * r * 0.62, 2.6, 2.6, i % 2 ? '#fff2b0' : col);
    }
    ctx.restore();
  },

  /* 공간 균열 룬 — 텔레포트 출발/도착 */
  riftFx(ctx, sx, e, k) {
    const col = e.color || '#bff2ff';
    const open = Math.sin(Math.min(1, k * 1.45) * Math.PI);
    const grow = 0.35 + open * 0.9;
    const rx = 13 * grow, ry = 32 * grow;
    ctx.save();
    ctx.translate(sx, e.y);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, ry);
    g.addColorStop(0, 'rgba(255,255,255,' + (0.85 * open) + ')');
    g.addColorStop(0.45, rgbaOf(col, 0.52 * open));
    g.addColorStop(1, rgbaOf(col, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    /* 회전하는 룬 링과 눈금 */
    ctx.rotate(k * 1.6 + (e.spin || 0));
    ctx.globalAlpha = open * 0.9;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, rx * 1.9, ry * 1.06, 0, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const px2 = Math.cos(ang) * rx * 1.9, py2 = Math.sin(ang) * ry * 1.06;
      pxRect(ctx, px2 - 1.5, py2 - 1.5, 3, 3, i % 2 ? '#ffffff' : col);
    }
    ctx.restore();
  },

  /* 시전·타격 위치의 회전 마법진 — 원소 마법 */
  magicCircleFx(ctx, sx, e, k) {
    const col = e.color || '#c8a8ff';
    const R = (e.r || 62) * (0.9 + 0.1 * Math.sin(k * 7));
    const a = Math.max(0, 1 - k) * 0.95;
    ctx.save();
    ctx.translate(sx, e.y);
    ctx.scale(1, 0.44);
    ctx.globalCompositeOperation = 'lighter';
    /* 바닥을 살짝 물들이는 보랏빛 원판 — 밝은 잔디 위에서도 윤곽이 산다 */
    const disc = ctx.createRadialGradient(0, 0, 2, 0, 0, R);
    disc.addColorStop(0, rgbaOf(col, 0.22 * a));
    disc.addColorStop(0.72, rgbaOf(col, 0.1 * a));
    disc.addColorStop(1, rgbaOf(col, 0));
    ctx.fillStyle = disc;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = col;
    ctx.globalAlpha = a;
    ctx.lineWidth = 3.6;
    for (const rr of [R, R * 0.74]) {
      ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = a * 0.8;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.46, 0, Math.PI * 2); ctx.stroke();
    /* 룬 문자 (회전) */
    ctx.rotate(k * 1.1 + (e.spin || 0));
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      ctx.save();
      ctx.rotate(ang);
      ctx.globalAlpha = a * (i % 3 === 0 ? 1 : 0.72);
      pxRect(ctx, R * 0.79, -1.7, R * 0.17, 3.4, i % 2 ? '#ffffff' : col);
      if (i % 4 === 0) pxRect(ctx, R * 0.87, -5.6, 2.8, 11.2, col);
      ctx.restore();
    }
    /* 안쪽 육망성 */
    ctx.globalAlpha = a * 0.9;
    ctx.lineWidth = 2;
    for (let t2 = 0; t2 < 2; t2++) {
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2 + t2 * Math.PI / 3;
        const px2 = Math.cos(ang) * R * 0.52, py2 = Math.sin(ang) * R * 0.52;
        if (i === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
      }
      ctx.closePath();
      ctx.stroke();
    }
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, R * 0.5);
    g.addColorStop(0, rgbaOf('#ffffff', 0.32 * (1 - k)));
    g.addColorStop(1, rgbaOf(col, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },

  /* 관통 화살·원소 마법의 빛줄기 빔 */
  beamFx(ctx, sx, e, k) {
    const col = e.color || '#ffe9a0';
    const len = e.len || 420;
    const fade = Math.max(0, 1 - k);
    const w = (e.thin ? (e.big ? 7 : 4) : (e.big ? 18 : 11)) * (1 - k * 0.7);
    ctx.save();
    ctx.translate(sx, e.y);
    ctx.scale(e.facing < 0 ? -1 : 1, 1);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, 0, len, 0);
    g.addColorStop(0, rgbaOf(col, 0.85 * fade));
    g.addColorStop(0.35, rgbaOf(col, 0.5 * fade));
    g.addColorStop(1, rgbaOf(col, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -w);
    ctx.lineTo(len, -w * 0.22);
    ctx.lineTo(len, w * 0.22);
    ctx.lineTo(0, w);
    ctx.closePath();
    ctx.fill();
    const core = ctx.createLinearGradient(0, 0, len * 0.85, 0);
    core.addColorStop(0, 'rgba(255,255,255,' + (0.95 * fade) + ')');
    core.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, -w * 0.22, len * 0.85, w * 0.44);
    /* 화살촉 섬광 */
    ctx.globalAlpha = fade * 0.9;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(len * 0.97, 0);
    ctx.lineTo(len * 0.97 - 26, -w * 0.8);
    ctx.lineTo(len * 0.97 - 26, w * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  /* 다중 충격 링 — 퍼져 나가는 지면/공중 파동 */
  shockRingFx(ctx, sx, e, k) {
    const r = (e.r || 24) * (0.35 + k * 1.5);
    const a = Math.max(0, 1 - k);
    ctx.save();
    /* v45 — 밝은 바탕에서도 링이 읽히게 어두운 테를 먼저 */
    ctx.globalAlpha = a * 0.4;
    ctx.strokeStyle = 'rgba(12,44,64,0.95)';
    ctx.lineWidth = (e.thin ? 3 : 6) * a + 1.2;
    ctx.beginPath(); ctx.ellipse(sx, e.y, r, r * 0.66, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a * (e.thin ? 0.8 : 0.95);
    ctx.strokeStyle = e.color || '#fff2c0';
    ctx.lineWidth = (e.thin ? 2 : 4.5) * a + 0.8;
    ctx.beginPath(); ctx.ellipse(sx, e.y, r, r * 0.66, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = a * 0.42;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(sx, e.y, r * 1.22, r * 0.8, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  },

  /* 돌진·텔레포트의 캐릭터 잔상 (겹마다 조금씩 다르게) */
  dashTrailFx(ctx, sx, e, k) {
    const col = e.color || '#ffd9a0';
    const a = Math.max(0, 1 - k) * (0.4 - (e.layer || 0) * 0.06);
    ctx.save();
    ctx.translate(sx, e.y);
    ctx.scale(e.facing < 0 ? -1 : 1, 1);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a;
    ctx.fillStyle = col;
    pxRect(ctx, -4, -26, 9, 26, col);
    ctx.beginPath(); ctx.ellipse(0, -34, 11, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(2, -62, 9, 0, Math.PI * 2); ctx.fill();
    /* 앞으로 뻗은 무기 잔상 */
    ctx.globalAlpha = a * 0.9;
    ctx.fillRect(6, -44, 30 + (e.layer || 0) * 8, 3.4);
    ctx.globalAlpha = a * 0.35;
    for (let i = 0; i < 3; i++) ctx.fillRect(-6 - i * 12, -50 + i * 12, 26, 2);
    ctx.restore();
  },

  /* 발사구 바람 소용돌이 — 속사 */
  windSpiralFx(ctx, sx, e, k) {
    const a = Math.max(0, 1 - k) * 0.85;
    ctx.save();
    ctx.translate(sx, e.y);
    ctx.scale(e.facing < 0 ? -1 : 1, 1);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const rot = k * 8 + i * 2.1;
      ctx.globalAlpha = a * (0.8 - i * 0.2);
      ctx.strokeStyle = i === 0 ? '#ffffff' : (i === 1 ? '#bfffe0' : '#8ef2b0');
      ctx.lineWidth = 2.6 - i * 0.6;
      ctx.beginPath();
      ctx.arc(0, 0, 7 + i * 6, rot, rot + 2.0);
      ctx.stroke();
    }
    ctx.globalAlpha = a * 0.8;
    for (let i = 0; i < 5; i++) {
      const ang = -0.7 + i * 0.34;
      const d = 5 + k * 28;
      pxRect(ctx, Math.cos(ang) * d, Math.sin(ang) * d, 2.4, 2.4, i % 2 ? '#ffffff' : '#c8ffe8');
    }
    ctx.restore();
  },

  /* 화살 잔상 궤적 — 다발 연사 */
  arrowStreakFx(ctx, sx, e, k) {
    const col = e.color || '#bfffe0';
    const a = Math.max(0, 1 - k);
    const len = (e.len || 52) * (1 - k * 0.4);
    ctx.save();
    ctx.translate(sx, e.y);
    ctx.scale(e.facing < 0 ? -1 : 1, 1);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(-len, 0, 4, 0);
    g.addColorStop(0, rgbaOf(col, 0));
    g.addColorStop(0.7, rgbaOf(col, 0.4 * a));
    g.addColorStop(1, rgbaOf('#ffffff', 0.85 * a));
    ctx.fillStyle = g;
    ctx.fillRect(-len, -2.2, len + 6, 4.4);
    ctx.globalAlpha = a * 0.7;
    for (let i = 0; i < 2; i++) pxRect(ctx, -len * 0.8 - i * 8, -5 + i * 9, len * 0.5, 1.6, col);
    ctx.restore();
  },

  /* 짧은 속성 스파크 (물리·화살·마법) */
  sparkFx(ctx, sx, e, k) {
    const a = Math.max(0, 1 - k);
    const sp = Math.hypot(e.vx || 0, e.vy || 0) || 1;
    const nx = (e.vx || 0) / sp, ny = (e.vy || 0) / sp;
    const len = (e.len || 8) * (0.5 + a);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a;
    ctx.strokeStyle = e.color || '#ffe9a8';
    ctx.lineWidth = e.big ? 2.8 : 2;
    ctx.beginPath();
    ctx.moveTo(sx, e.y);
    ctx.lineTo(sx - nx * len, e.y - ny * len);
    ctx.stroke();
    ctx.restore();
  },

  /* 기타 선율의 치유 파동 (공격 연출과 분리) */
  healWaveFx(ctx, sx, e, k) {
    const col = e.color || '#a8ffc8';
    const a = Math.max(0, 1 - k);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a * 0.7;
    ctx.strokeStyle = col;
    ctx.lineWidth = 3 * a + 1;
    ctx.beginPath(); ctx.ellipse(sx, e.y, 12 + k * 26, (12 + k * 26) * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = a * 0.95;
    for (let i = 0; i < 4; i++) {
      const px2 = sx + (i - 1.5) * 11 + Math.sin(k * 6 + i) * 3;
      const py2 = e.y - 10 - k * (34 + i * 6);
      pxRect(ctx, px2 - 4, py2 - 1.2, 8, 2.4, col);
      pxRect(ctx, px2 - 1.2, py2 - 4, 2.4, 8, col);
    }
    ctx.restore();
  },

  /* 작은 별 — 은동이 짖기·음표 반짝임 */
  starSpark(ctx, x, y, r, color) {
    ctx.fillStyle = color || '#fff6d8';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const rr = i % 2 === 0 ? r : r * 0.36;
      const px2 = x + Math.cos(ang) * rr, py2 = y + Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
    }
    ctx.closePath();
    ctx.fill();
  },

  /* ============================================================
     이펙트
     ============================================================ */
  drawEffect(ctx, e, sx, t) {
    if (e.delay > 0) return;
    const k = 1 - e.life / e.maxLife;
    switch (e.type) {
      case 'damage': this.damageNumber(ctx, e, sx); break;
      case 'float': this.floatText(ctx, e, sx); break;
      case 'hit': this.hitBurst(ctx, sx, e.y, k, e.big, e.attr); break;
      case 'sparkle': {
        ctx.save();
        ctx.globalAlpha = Math.max(0, e.life / e.maxLife) * 0.95;
        const s = 2 + (1 - k) * 2;
        pxRect(ctx, sx - s / 2, e.y - s / 2, s, s, e.color || '#fff2b0');
        ctx.restore();
        break;
      }
      case 'dust': {
        ctx.save();
        ctx.globalAlpha = Math.max(0, e.life / e.maxLife) * 0.65;
        ctx.fillStyle = '#efe2c6';
        ctx.beginPath();
        ctx.arc(sx, e.y, 2.5 + k * 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }
      case 'cloud': {
        ctx.save();
        ctx.globalAlpha = Math.max(0, e.life / e.maxLife) * 0.9;
        ctx.fillStyle = k > 0.55 ? '#e8fbff' : '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, e.y, e.r * (1 + k * 1.7), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha *= 0.6;
        ctx.beginPath();
        ctx.arc(sx + 4, e.y + 2, e.r * (1 + k * 1.2) * 0.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }
      case 'ring': {
        ctx.save();
        ctx.globalAlpha = (1 - k) * 0.85;
        ctx.strokeStyle = '#d8f6ff';
        ctx.lineWidth = 3.5 * (1 - k) + 1;
        ctx.beginPath();
        ctx.arc(sx, e.y, 8 + k * 34, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'magicburst': {
        ctx.save();
        const radius = (e.big ? 38 : 26) * (0.42 + k * 0.9);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, 1 - k) * 0.9;
        const glow = ctx.createRadialGradient(sx, e.y, 1, sx, e.y, radius);
        glow.addColorStop(0, '#ffffff');
        glow.addColorStop(0.24, '#f4e6ff');
        glow.addColorStop(0.62, '#bd86ff');
        glow.addColorStop(1, 'rgba(112,60,205,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(sx, e.y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = Math.max(0, 1 - k) * 0.82;
        ctx.strokeStyle = '#f7eaff';
        ctx.lineWidth = (e.big ? 3.5 : 2.5) * (1 - k) + 0.7;
        ctx.beginPath();
        ctx.arc(sx, e.y, radius * 0.72, t * 2, t * 2 + Math.PI * 1.65);
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'slash': this.crescent(ctx, sx, e.y, e.facing, k, e.big, e.step); break;
      case 'wave': this.powerWave(ctx, sx, e.y, k, e.facing); break;
      case 'slam': this.slamImpact(ctx, sx, e.y, k, e.big); break;
      case 'whirl': {
        ctx.save();
        ctx.translate(sx, e.y);
        const r = 40 + k * 120;
        ctx.globalAlpha = (1 - k) * 0.9;
        ctx.strokeStyle = e.color || '#ffcf6a';
        ctx.lineWidth = 7 * (1 - k) + 1.5;
        for (let i = 0; i < 3; i++) {
          const a0 = t * 9 + i * 2.1;
          ctx.beginPath();
          ctx.arc(0, 0, r * (1 - i * 0.14), a0, a0 + 2.2);
          ctx.stroke();
        }
        ctx.globalAlpha = (1 - k) * 0.45;
        ctx.strokeStyle = '#fff6d8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'afterimage': {
        ctx.save();
        ctx.globalAlpha = Math.max(0, e.life / e.maxLife) * 0.5;
        ctx.fillStyle = '#bff2ff';
        ctx.beginPath();
        ctx.ellipse(sx, e.y - 34, 12, 26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = Math.max(0, e.life / e.maxLife) * 0.8;
        ctx.fillStyle = '#e8ffff';
        for (let i = 0; i < 4; i++) {
          const a = i * 1.6 + k * 3;
          pxRect(ctx, sx + Math.cos(a) * (10 + k * 20), e.y - 34 + Math.sin(a) * (14 + k * 24), 3, 3, '#ffffff');
        }
        ctx.restore();
        break;
      }
      /* v40 — 회피 대시 잔상: 지나간 자리에 플레이어 실루엣을 3~4겹으로 남긴다 */
      case 'dodgeGhost': {
        const a = Math.max(0, e.life / e.maxLife);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        /* 발밑 푸른 잔광 */
        const gr = ctx.createRadialGradient(sx, e.y - 28, 2, sx, e.y - 28, 40);
        gr.addColorStop(0, `rgba(150,235,255,${0.46 * a})`);
        gr.addColorStop(0.55, `rgba(120,200,255,${0.18 * a})`);
        gr.addColorStop(1, 'rgba(110,190,255,0)');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.ellipse(sx, e.y - 28, 26, 44, 0, 0, Math.PI * 2);
        ctx.fill();
        /* 플레이어 시트/도트 실루엣 — 두 번 그려 윤곽을 살린다 */
        if (e.snap) {
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 0.55 * a;
          this.drawPlayer(ctx, sx, e.y, e.snap, e.t || 0);
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.30 * a;
          this.drawPlayer(ctx, sx + (e.facing || 1) * 1.5, e.y - 1, e.snap, e.t || 0);
        }
        /* 진행 방향 속도선 2줄 */
        ctx.globalAlpha = 0.42 * a;
        ctx.fillStyle = '#d8f6ff';
        for (let i = 0; i < 2; i++) {
          const yy = e.y - 58 + i * 22;
          ctx.fillRect(sx - (e.facing || 1) * (10 + i * 6), yy, 20 + i * 8, 2);
        }
        ctx.restore();
        break;
      }
      case 'dodgeFlash': {
        const a = Math.max(0, 1 - k);
        ctx.save();
        ctx.translate(sx, e.y);
        ctx.scale((e.facing || 1) < 0 ? -1 : 1, 1);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a * 0.85;
        ctx.strokeStyle = e.color || '#d8f6ff';
        ctx.lineWidth = 2.4;
        for (let i = 0; i < 3; i++) {
          ctx.globalAlpha = a * (0.7 - i * 0.18);
          ctx.beginPath();
          ctx.arc(0, 0, 12 + i * 7 + k * 16, -0.9, 0.9);
          ctx.stroke();
        }
        /* 앞으로 빠져나가는 속도선 */
        ctx.globalAlpha = a * 0.7;
        for (let i = 0; i < 4; i++) {
          ctx.fillRect(-8 - k * (12 + i * 9), -46 + i * 12, 14 + k * 20, 2);
        }
        ctx.restore();
        break;
      }
      /* v40 — 기절 별 · 빙결 결정 */
      case 'stunStars': {
        const a = Math.max(0, 1 - k * 0.6);
        ctx.save();
        ctx.globalAlpha = a;
        for (let i = 0; i < 3; i++) {
          const ang = k * 7 + i * (Math.PI * 2 / 3);
          const px = sx + Math.cos(ang) * 15;
          const py = e.y + Math.sin(ang) * 5 - 2;
          ctx.fillStyle = i % 2 ? '#fff3a0' : '#ffe066';
          ctx.beginPath();
          for (let s2 = 0; s2 < 5; s2++) {
            const a1 = -Math.PI / 2 + s2 * (Math.PI * 2 / 5);
            const a2 = a1 + Math.PI / 5;
            ctx.lineTo(px + Math.cos(a1) * 4, py + Math.sin(a1) * 4);
            ctx.lineTo(px + Math.cos(a2) * 1.7, py + Math.sin(a2) * 1.7);
          }
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        break;
      }
      case 'freezeBurst': {
        const a = Math.max(0, 1 - k);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a * 0.8;
        ctx.strokeStyle = e.color || '#bfe8ff';
        ctx.lineWidth = 2;
        const r = (e.r || 30) * (0.5 + k * 0.9);
        for (let i = 0; i < 6; i++) {
          const ang = i * (Math.PI / 3) + 0.3;
          ctx.beginPath();
          ctx.moveTo(sx + Math.cos(ang) * r * 0.3, e.y + Math.sin(ang) * r * 0.75);
          ctx.lineTo(sx + Math.cos(ang) * r, e.y + Math.sin(ang) * r * 1.15);
          ctx.stroke();
        }
        ctx.globalAlpha = a * 0.28;
        ctx.fillStyle = e.color || '#bfe8ff';
        ctx.beginPath();
        ctx.ellipse(sx, e.y, r * 0.9, r * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }
      case 'burst': {
        ctx.save();
        const col = e.color || '#cfe4ff';
        const r = (e.r || 60) * (0.4 + k * 0.9);
        /* v45 — 밝은 바탕에서도 읽히게 색을 먼저 불투명하게 엊는다 */
        ctx.globalAlpha = Math.max(0, 1 - k) * 0.5;
        ctx.fillStyle = rgbaOf(col, 0.55);
        ctx.beginPath(); ctx.arc(sx, e.y, r * 0.92, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.max(0, 1 - k) * 0.8;
        const g = ctx.createRadialGradient(sx, e.y, 3, sx, e.y, r);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.4, col);
        g.addColorStop(1, 'rgba(120,140,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(sx, e.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = Math.max(0, 1 - k) * 0.9;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4 * (1 - k) + 0.6;
        ctx.beginPath();
        ctx.ellipse(sx, e.y + 24, r * 1.1, r * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        break;
      }
      case 'note': this.noteFx(ctx, sx, e, k); break;
      case 'applause': this.applauseFx(ctx, sx, e, k); break;
      case 'bark': this.barkFx(ctx, sx, e, k); break;
      case 'melody': this.melodyFx(ctx, sx, e, k); break;
      case 'confetti': this.confettiFx(ctx, sx, e, k); break;
      case 'splash': {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - k) * 0.95;
        ctx.strokeStyle = '#e8fbff';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(sx, e.y, 5 + k * 28, (5 + k * 28) * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (i - 2) * 0.36;
          const d = k * 24;
          pxRect(ctx, sx + Math.cos(a) * d - 1.2, e.y + Math.sin(a) * d - 1.2, 2.8, 2.8, '#e8fbff');
        }
        ctx.restore();
        break;
      }
      case 'levelup': this.levelUpFx(ctx, sx, e.y, k, e.life); break;
      case 'critburst': this.critBurst(ctx, sx, e.y, k, e.big); break;
      case 'pillar': this.lightPillar(ctx, sx, e.y, k, e.color, e.thin); break;
      case 'soothe': this.sootheWave(ctx, sx, e.y, k); break;
      case 'impact': this.impactStar(ctx, sx, e.y, k, e.color); break;
      /* 13단계 — 스킬 이펙트 고도화 */
      case 'bladeArc': this.bladeArcFx(ctx, sx, e, k); break;
      case 'rift': this.riftFx(ctx, sx, e, k); break;
      case 'magicCircle': this.magicCircleFx(ctx, sx, e, k); break;
      case 'beam': this.beamFx(ctx, sx, e, k); break;
      case 'shockRing': this.shockRingFx(ctx, sx, e, k); break;
      case 'dashTrail': this.dashTrailFx(ctx, sx, e, k); break;
      case 'windSpiral': this.windSpiralFx(ctx, sx, e, k); break;
      case 'arrowStreak': this.arrowStreakFx(ctx, sx, e, k); break;
      case 'spark': this.sparkFx(ctx, sx, e, k); break;
      case 'healWave': this.healWaveFx(ctx, sx, e, k); break;
      /* v45 — 스킬 이펙트 강화 */
      case 'rayBurst': this.rayBurstFx(ctx, sx, e, k); break;
      case 'runeRing': this.runeRingFx(ctx, sx, e, k); break;
      case 'bladeFan': this.bladeFanFx(ctx, sx, e, k); break;
      case 'shard': this.shardFx(ctx, sx, e, k); break;
      case 'crack': this.crackFx(ctx, sx, e, k); break;
      case 'darkWave': this.darkWaveFx(ctx, sx, e, k); break;
      case 'sigil': this.sigilFx(ctx, sx, e, k); break;
      case 'constellation': this.constellationFx(ctx, sx, e, k); break;
      case 'auraOrb': this.auraOrbFx(ctx, sx, e, k); break;
      case 'wisp': this.wispFx(ctx, sx, e, k); break;
      /* 3-1단계 — 2차 전직 스킬 */
      case 'holyCross': this.holyCrossFx(ctx, sx, e, k); break;
      case 'fallBlade': this.fallBladeFx(ctx, sx, e, k); break;
      case 'arrowFall': this.arrowFallFx(ctx, sx, e, k); break;
      case 'meteorFall': this.meteorFallFx(ctx, sx, e, k); break;
      default: break;
    }
  },

  /* ============================================================
     v45 — 스킬 이펙트 강화 (플레이어=밝고 시원한 빛 / 보스=무겁고 어두운 결)
       rayBurst · runeRing · bladeFan · shard · crack · darkWave · sigil · constellation · auraOrb
     ============================================================ */
  /** 한 점에서 뻗는 빛살 — 밝은 타격 섬광 (플레이어) */
  rayBurstFx(ctx, sx, e, k) {
    const col = e.color || '#d8f6ff';
    const core = e.core || '#ffffff';
    const fade = Math.max(0, 1 - k);
    if (fade <= 0) return;
    const len = (e.len || 44) * (0.34 + k * 1.05);
    const n = e.rays || 12;
    const spin = (e.spin || 0) + k * (e.spinRate || 0.6);
    ctx.save();
    ctx.translate(sx, e.y);
    /* v45 — 바탕색이 밝아도 중심이 보이도록 색 원판을 먼저 */
    ctx.globalAlpha = 0.34 * fade;
    ctx.fillStyle = rgbaOf(col, 0.6);
    ctx.beginPath(); ctx.arc(0, 0, len * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, len * 0.62);
    g.addColorStop(0, rgbaOf(core, 0.72 * fade));
    g.addColorStop(0.34, rgbaOf(col, 0.4 * fade));
    g.addColorStop(1, rgbaOf(col, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, len * 0.62, 0, Math.PI * 2); ctx.fill();
    /* 길고 짧은 빛살 교차 — 바깥은 청록으로 남겨 따뜻한 배경 위에서도 읽힌다 */
    for (let i = 0; i < n; i++) {
      const ang = spin + i * (Math.PI * 2 / n) + (i % 2) * 0.11;
      const l = len * (i % 2 ? 0.58 : 1);
      const w = i % 2 ? 0.03 : 0.045;
      ctx.globalAlpha = fade * (i % 2 ? 0.55 : 0.9);
      ctx.fillStyle = i % 2 ? col : core;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang - w) * 5, Math.sin(ang - w) * 5);
      ctx.lineTo(Math.cos(ang) * l * 0.62, Math.sin(ang) * l * 0.62);
      ctx.lineTo(Math.cos(ang + w) * 5, Math.sin(ang + w) * 5);
      ctx.closePath();
      ctx.fill();
      /* 끝동은 청록 — 백색이 해변·낙엽 위에서 사라지지 않게 */
      ctx.globalAlpha = fade * 0.85;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang - w) * l * 0.6, Math.sin(ang - w) * l * 0.6);
      ctx.lineTo(Math.cos(ang) * l, Math.sin(ang) * l);
      ctx.lineTo(Math.cos(ang + w) * l * 0.6, Math.sin(ang + w) * l * 0.6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  },

  /** 회전하는 룬 링 — 마법 시전·착지의 의식적인 문양 (magicCircle 과 다른 윤곽) */
  runeRingFx(ctx, sx, e, k) {
    const col = e.color || '#8fe8ff';
    const a = Math.max(0, 1 - k) * (e.fadeIn ? Math.min(1, k * 4) : 1);
    if (a <= 0) return;
    const R = (e.r || 52) * (0.86 + 0.14 * Math.sin(k * 5));
    const dir = e.dir === -1 ? -1 : 1;
    const spin = (e.spin || 0) + dir * k * 2.1;
    ctx.save();
    ctx.translate(sx, e.y);
    ctx.scale(1, 0.46);
    ctx.globalCompositeOperation = 'lighter';
    /* 옅은 원판 */
    const disc = ctx.createRadialGradient(0, 0, 2, 0, 0, R);
    disc.addColorStop(0, rgbaOf(col, 0.16 * a));
    disc.addColorStop(0.8, rgbaOf(col, 0.06 * a));
    disc.addColorStop(1, rgbaOf(col, 0));
    ctx.fillStyle = disc;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    /* 바깥 링 + 12 눈금 */
    ctx.globalAlpha = a;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, R * 0.78, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const ang = spin + i * (Math.PI * 2 / 12);
      const r0 = R * (i % 3 === 0 ? 0.8 : 0.87);
      ctx.lineWidth = i % 3 === 0 ? 2.6 : 1.6;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
      ctx.lineTo(Math.cos(ang) * R * 1.03, Math.sin(ang) * R * 1.03);
      ctx.stroke();
    }
    /* 안쪽 다이아 룬 3개 */
    ctx.globalAlpha = a * 0.85;
    for (let i = 0; i < 3; i++) {
      const ang = -spin * 1.4 + i * (Math.PI * 2 / 3);
      const px2 = Math.cos(ang) * R * 0.52, py2 = Math.sin(ang) * R * 0.52;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(px2, py2 - 4); ctx.lineTo(px2 + 3.4, py2);
      ctx.lineTo(px2, py2 + 4); ctx.lineTo(px2 - 3.4, py2);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  },

  /** 비대칭 회전 검날 — 회전베기의 실루엣을 아크와 구분한다 */
  bladeFanFx(ctx, sx, e, k) {
    const col = e.color || '#8fe8ff';
    const fade = Math.max(0, 1 - k);
    if (fade <= 0) return;
    const R = (e.r || 78) * (0.7 + k * 0.55);
    const spin = (e.spin || 0) + k * 7.2;
    ctx.save();
    ctx.translate(sx, e.y);
    /* 먼저 진한 청록 바탕을 불투명하게 — 밝은 마을 바탕에서도 검날의 윤곽이 남는다 */
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 4; i++) {
      const ang = spin + i * (Math.PI / 2);
      const long = R * (0.86 + (i % 2) * 0.2);
      ctx.globalAlpha = fade * 0.5;
      ctx.fillStyle = e.edge || 'rgba(18,72,96,0.85)';
      this.bladeShape(ctx, ang, R, long, 0.5);
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const ang = spin + i * (Math.PI / 2);
      const long = R * (0.86 + (i % 2) * 0.2);
      ctx.globalAlpha = fade * (0.72 - i * 0.1);
      const g = ctx.createLinearGradient(Math.cos(ang) * R * 0.2, Math.sin(ang) * R * 0.2, Math.cos(ang) * long, Math.sin(ang) * long);
      g.addColorStop(0, rgbaOf(col, 0.06));
      g.addColorStop(0.5, rgbaOf(col, 0.55));
      g.addColorStop(0.86, 'rgba(255,255,255,0.9)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      this.bladeShape(ctx, ang, R, long, 0.44);
    }
    /* 중심의 하늘빛 칼자루 섬광 */
    ctx.globalAlpha = fade * 0.75;
    ctx.fillStyle = '#eaffff';
    ctx.beginPath(); ctx.arc(0, 0, 6 * (1 - k * 0.5), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },

  /** bladeFan 공통 — 부채꼴 검날 한 장 */
  bladeShape(ctx, ang, R, long, wing) {
    ctx.beginPath();
    ctx.moveTo(Math.cos(ang - wing) * R * 0.34, Math.sin(ang - wing) * R * 0.34);
    ctx.quadraticCurveTo(Math.cos(ang - 0.1) * long * 0.8, Math.sin(ang - 0.1) * long * 0.8, Math.cos(ang) * long, Math.sin(ang) * long);
    ctx.quadraticCurveTo(Math.cos(ang + 0.1) * long * 0.8, Math.sin(ang + 0.1) * long * 0.8, Math.cos(ang + wing) * R * 0.34, Math.sin(ang + wing) * R * 0.34);
    ctx.closePath();
    ctx.fill();
  },

  /** 부서지는 파편 — 밝은 유리 조각(플레이어) / 검은 잔해(보스 e.dark) */
  shardFx(ctx, sx, e, k) {
    const a = Math.max(0, 1 - k);
    if (a <= 0) return;
    const col = e.color || (e.dark ? '#3a1830' : '#d8f6ff');
    const ang = Math.atan2(e.vy || 0, e.vx || 0);
    const len = (e.len || 9) * (0.5 + a * 0.8);
    const wide = (e.wide || 3) * (0.6 + a * 0.6);
    ctx.save();
    ctx.translate(sx, e.y);
    ctx.rotate(ang + (e.rot || 0) * k);
    if (!e.dark) ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a * (e.dark ? 0.92 : 0.88);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(len, 0); ctx.lineTo(-len * 0.35, -wide); ctx.lineTo(-len * 0.7, 0); ctx.lineTo(-len * 0.35, wide);
    ctx.closePath(); ctx.fill();
    if (!e.dark) {
      ctx.globalAlpha = a * 0.55;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-len * 0.3, -0.9, len * 0.9, 1.8);
    } else {
      /* 검은 잔해의 날카로운 테두리 */
      ctx.globalAlpha = a * 0.75;
      ctx.strokeStyle = e.rim || 'rgba(208,120,150,0.75)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    ctx.restore();
  },

  /** 땅이 갈라지는 금 — 보스 강타의 착지 */
  crackFx(ctx, sx, e, k) {
    const a = Math.max(0, 1 - k);
    if (a <= 0) return;
    const spread = (e.r || 90) * (0.25 + k * 0.95);
    const col = e.color || '#d06a7a';
    const dark = e.color2 || '#160a12';
    ctx.save();
    ctx.translate(sx, e.y);
    ctx.globalAlpha = a * 0.9;
    ctx.lineCap = 'round';
    for (let b = 0; b < (e.branches || 5); b++) {
      const seed = (e.seed || 7) + b * 13.7;
      let ang = (b / (e.branches || 5)) * Math.PI * 2 + Math.sin(seed) * 0.5;
      let px2 = 0, py2 = 0;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      let segs = 4;
      let r = spread;
      for (let s = 0; s < segs; s++) {
        ang += Math.sin(seed * (s + 1.7)) * 0.42;
        px2 += Math.cos(ang) * (r / segs);
        py2 += Math.sin(ang) * (r / segs) * 0.42;
        ctx.lineTo(px2, py2);
        if (s === 1 || s === 2) {
          /* 가지 하나 */
          const bx = px2 + Math.cos(ang + 0.9) * r * 0.16;
          const by = py2 + Math.sin(ang + 0.9) * r * 0.16 * 0.42;
          ctx.moveTo(px2, py2); ctx.lineTo(bx, by); ctx.moveTo(px2, py2);
        }
      }
      ctx.strokeStyle = dark;
      ctx.lineWidth = 5.2 * a + 1;
      ctx.stroke();
      ctx.strokeStyle = rgbaOf(col, 0.8 * a);
      ctx.lineWidth = 2.1 * a + 0.6;
      ctx.stroke();
    }
    /* 갈라진 틈에서 새어 나오는 어두운 열기 */
    const g = ctx.createRadialGradient(0, 0, 3, 0, 0, spread * 0.7);
    g.addColorStop(0, rgbaOf(col, 0.28 * a));
    g.addColorStop(1, rgbaOf(col, 0));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, 0, spread * 0.7, spread * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },

  /** 무겁게 밀려오는 어두운 파동 — 보스의 지면 강타 (톱니 진 테두리) */
  darkWaveFx(ctx, sx, e, k) {
    const a = Math.max(0, 1 - k);
    if (a <= 0) return;
    const R = (e.r || 110) * (0.16 + k * 1.06);
    const col = e.color || '#8a2a4a';
    const n = e.jag || 26;
    ctx.save();
    ctx.translate(sx, e.y);
    ctx.scale(1, e.squash || 0.42);
    /* 어두운 몸통 — 화면에서 검은 덩어리로 읽힌다 */
    ctx.globalAlpha = a * 0.55;
    ctx.fillStyle = e.body || 'rgba(22,8,18,0.85)';
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const ang = (i / n) * Math.PI * 2;
      const jag = 1 + Math.sin(i * 2.7 + (e.seed || 0)) * 0.055;
      const rr = R * jag;
      const px2 = Math.cos(ang) * rr, py2 = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
    }
    ctx.closePath();
    ctx.fill();
    /* 안쪽은 비우고 테두리만 밝게 — 전조 위에 얹혀도 바닥이 보인다 */
    ctx.globalAlpha = a;
    ctx.strokeStyle = col;
    ctx.lineWidth = 7.2 * a + 1.8;
    ctx.stroke();
    ctx.globalAlpha = a * 0.55;
    ctx.strokeStyle = 'rgba(255,214,228,0.9)';
    ctx.lineWidth = 2.4 * a + 0.8;
    ctx.stroke();
    ctx.globalAlpha = a * 0.6;
    ctx.strokeStyle = 'rgba(255,190,210,0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i <= n; i++) {
      const ang = (i / n) * Math.PI * 2;
      const jag = 1 + Math.sin(i * 2.7 + (e.seed || 0)) * 0.055;
      const rr = R * jag * 0.96;
      const px2 = Math.cos(ang) * rr, py2 = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px2, py2); else ctx.lineTo(px2, py2);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  },

  /** 보스 전조 문양 — 바닥에 먼저 깔리고 안쪽 원이 오므라든다 (player=밝은 청록 / boss=자주) */
  sigilFx(ctx, sx, e, k) {
    const a = Math.max(0, 1 - k) * (e.linger ? 1 : Math.min(1, k * 6));
    if (a <= 0) return;
    const R = (e.r || 66);
    const boss = e.owner !== 'player';
    const col = e.color || (boss ? '#b0496e' : '#7fe8ff');
    const spin = (e.spin || 0) + k * (e.dir === -1 ? -1.4 : 1.4);
    const pulse = 0.72 + 0.28 * Math.sin(k * 26);
    ctx.save();
    ctx.translate(sx, e.y);
    ctx.scale(1, 0.4);
    /* 바닥판 — 어두운 원판으로 경계를 먼저 잡는다 (밝은 바닥·어두운 바닥 모두) */
    ctx.globalAlpha = a * (boss ? 0.8 : 0.45);
    ctx.fillStyle = boss ? 'rgba(14,4,12,0.85)' : 'rgba(6,26,34,0.55)';
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    /* 안쪽을 비우는 그라데이션 — 바닥 무늬가 살짝 보이게 */
    const hole = ctx.createRadialGradient(0, 0, R * 0.15, 0, 0, R * 0.92);
    hole.addColorStop(0, rgbaOf(col, 0));
    hole.addColorStop(0.75, rgbaOf(col, 0.14 * a));
    hole.addColorStop(1, rgbaOf(col, 0.34 * a));
    ctx.globalAlpha = 1;
    ctx.fillStyle = hole;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.92, 0, Math.PI * 2); ctx.fill();
    /* 바깥 테두리 — 굵고 밝게 */
    ctx.globalAlpha = a * 0.95;
    ctx.strokeStyle = col;
    ctx.lineWidth = (boss ? 5.5 : 4) * pulse;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = a * 0.8;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, R - 3, 0, Math.PI * 2); ctx.stroke();
    /* 안쪽으로 오므라드는 링 — 남은 시간이 눈으로 읽힌다 */
    const inner = R * clamp(1 - k * 1.02, 0.08, 1);
    ctx.globalAlpha = a * 0.95;
    ctx.strokeStyle = col;
    ctx.lineWidth = boss ? 3.4 : 2.4;
    ctx.beginPath(); ctx.arc(0, 0, inner, 0, Math.PI * 2); ctx.stroke();
    /* 회전 눈금 — 큰 쪽 */
    ctx.lineWidth = boss ? 3 : 2.2;
    for (let i = 0; i < 12; i++) {
      const ang = spin + i * (Math.PI / 6);
      const r0 = R * (i % 3 === 0 ? 0.78 : 0.86);
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
      ctx.lineTo(Math.cos(ang) * R * 0.99, Math.sin(ang) * R * 0.99);
      ctx.stroke();
    }
    /* 중심 표식 — 마름모 + 사방 짧은 선 */
    ctx.globalAlpha = a;
    ctx.fillStyle = col;
    const s2 = boss ? 7 : 5;
    ctx.beginPath();
    ctx.moveTo(0, -s2 * 1.3); ctx.lineTo(s2 * 1.9, 0); ctx.lineTo(0, s2 * 1.3); ctx.lineTo(-s2 * 1.9, 0);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = a * 0.7;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 4; i++) {
      const ang = i * Math.PI / 2 + spin * 0.4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * s2 * 2.4, Math.sin(ang) * s2 * 2.4);
      ctx.lineTo(Math.cos(ang) * s2 * 3.6, Math.sin(ang) * s2 * 3.6);
      ctx.stroke();
    }
    ctx.restore();
  },

  /** 성좌 — 점들을 잇는 별자리 선 (아크메이지 궁극기) */
  constellationFx(ctx, sx, e, k) {
    const a = Math.max(0, 1 - k * 0.9);
    if (a <= 0) return;
    const pts = e.points || [];
    const col = e.color || '#e0d0ff';
    const reveal = Math.min(1, k * 2.2);
    ctx.save();
    ctx.translate(sx, e.y);
    ctx.globalCompositeOperation = 'lighter';
    /* 선 */
    ctx.globalAlpha = a * 0.75;
    ctx.strokeStyle = rgbaOf(col, 0.8);
    ctx.lineWidth = 1.6;
    const upto = (pts.length - 1) * reveal;
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i > upto) break;
      const p0 = pts[i];
      if (i === 0) ctx.moveTo(p0[0], p0[1]);
      else {
        const prev = pts[i - 1];
        const t2 = Math.min(1, upto - (i - 1));
        ctx.lineTo(prev[0] + (p0[0] - prev[0]) * t2, prev[1] + (p0[1] - prev[1]) * t2);
      }
    }
    ctx.stroke();
    /* 별 */
    for (let i = 0; i < pts.length; i++) {
      if (i > upto + 0.001) break;
      const [px2, py2] = pts[i];
      const tw = 0.75 + 0.25 * Math.sin(k * 26 + i * 1.7);
      ctx.globalAlpha = a * tw;
      this.starSpark(ctx, px2, py2, e.big ? 4.4 : 3.2, i % 3 ? '#ffffff' : col);
    }
    ctx.restore();
  },

  /** 떠다니는 작은 기운 — 안개·망령의 잔향, 어두운 쪽은 속이 검게 */
  wispFx(ctx, sx, e, k) {
    const a = Math.max(0, 1 - k);
    if (a <= 0) return;
    const r = (e.r || 3) * (0.6 + a * 0.8);
    const col = e.color || (e.dark ? '#4a8a9a' : '#c8f0ff');
    const tail = 12;
    ctx.save();
    ctx.translate(sx, e.y);
    if (!e.dark) ctx.globalCompositeOperation = 'lighter';
    const sp = Math.hypot(e.vx || 0, e.vy || 0) || 1;
    const nx = (e.vx || 0) / sp, ny = (e.vy || 0) / sp;
    const g = ctx.createLinearGradient(0, 0, -nx * tail, -ny * tail);
    g.addColorStop(0, rgbaOf(col, 0.55 * a));
    g.addColorStop(1, rgbaOf(col, 0));
    ctx.strokeStyle = g;
    ctx.lineWidth = r * 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-nx * tail, -ny * tail); ctx.stroke();
    const orb = ctx.createRadialGradient(0, 0, 0.5, 0, 0, r * 2.2);
    if (e.dark) {
      orb.addColorStop(0, rgbaOf(col, 0.9 * a));
      orb.addColorStop(0.5, 'rgba(10,4,8,' + (0.5 * a) + ')');
      orb.addColorStop(1, 'rgba(8,2,6,0)');
    } else {
      orb.addColorStop(0, 'rgba(255,255,255,' + (0.9 * a) + ')');
      orb.addColorStop(0.45, rgbaOf(col, 0.5 * a));
      orb.addColorStop(1, rgbaOf(col, 0));
    }
    ctx.fillStyle = orb;
    ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  },

  /** 맺히는 기운 — 보스 예열(어둡게) / 플레이어 시전(밝게) */
  auraOrbFx(ctx, sx, e, k) {
    const a = Math.max(0, 1 - k);
    if (a <= 0) return;
    const pulse = 0.9 + 0.1 * Math.sin(k * 18);
    const R = (e.r || 34) * (0.35 + k * 0.75) * pulse;
    const col = e.color || (e.dark ? '#5a1030' : '#bff2ff');
    ctx.save();
    ctx.translate(sx, e.y);
    if (!e.dark) ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, R);
    if (e.dark) {
      g.addColorStop(0, rgbaOf(col, 0.85 * a));
      g.addColorStop(0.55, 'rgba(14,4,10,' + (0.55 * a) + ')');
      g.addColorStop(1, 'rgba(10,2,8,0)');
    } else {
      g.addColorStop(0, 'rgba(255,255,255,' + (0.85 * a) + ')');
      g.addColorStop(0.45, rgbaOf(col, 0.5 * a));
      g.addColorStop(1, rgbaOf(col, 0));
    }
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    /* 테두리 고리 */
    ctx.globalAlpha = a * (e.dark ? 0.8 : 0.55);
    ctx.strokeStyle = e.dark ? col : '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.78, k * 5, k * 5 + Math.PI * 1.4); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, R * 0.78, k * 5 + Math.PI, k * 5 + Math.PI * 2.4); ctx.stroke();
    ctx.restore();
  },

  /* ============================================================
     3-1단계 — 2차 전직 스킬 드로잉
     ============================================================ */
  /** 성스러운 십자 검기 — 빛의 십자 + 후광이 퍼진다 */
  holyCrossFx(ctx, sx, e, k) {
    const col = e.color || '#fff6d8';
    const fade = Math.max(0, 1 - k);
    const len = (e.big ? 62 : 40) * (0.6 + k * 0.5);
    ctx.save();
    ctx.translate(sx, e.y);
    ctx.globalCompositeOperation = 'lighter';
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 1.5);
    glow.addColorStop(0, `rgba(255,255,255,${0.75 * fade})`);
    glow.addColorStop(0.35, rgbaOf(col, 0.42 * fade));
    glow.addColorStop(1, rgbaOf(col, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, len * 1.5, 0, Math.PI * 2);
    ctx.fill();
    /* 세로 광검 */
    const vg = ctx.createLinearGradient(0, -len * 2, 0, len * 2);
    vg.addColorStop(0, rgbaOf(col, 0));
    vg.addColorStop(0.5, `rgba(255,255,255,${0.92 * fade})`);
    vg.addColorStop(1, rgbaOf(col, 0));
    ctx.fillStyle = vg;
    ctx.fillRect(-2.6 - (e.big ? 1.4 : 0), -len * 2, 5.2 + (e.big ? 2.8 : 0), len * 4);
    /* 가로 광선 */
    const hg = ctx.createLinearGradient(-len * 1.6, 0, len * 1.6, 0);
    hg.addColorStop(0, rgbaOf(col, 0));
    hg.addColorStop(0.5, `rgba(255,255,255,${0.85 * fade})`);
    hg.addColorStop(1, rgbaOf(col, 0));
    ctx.fillStyle = hg;
    ctx.fillRect(-len * 1.6, -2.2 - (e.big ? 1 : 0), len * 3.2, 4.4 + (e.big ? 2 : 0));
    /* 십자 중심의 별 */
    ctx.fillStyle = `rgba(255,255,255,${0.9 * fade})`;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + k * 0.6;
      const r = i % 2 === 0 ? len * 0.34 : len * 0.13;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  /** 내려꽂히는 빛의 검 — 위에서 아래로 길게 */
  fallBladeFx(ctx, sx, e, k) {
    const col = e.color || '#fff6d8';
    const fade = Math.max(0, 1 - k);
    const reach = 150 + k * 40;
    ctx.save();
    ctx.translate(sx, e.y);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, -reach, 0, 14);
    g.addColorStop(0, rgbaOf(col, 0));
    g.addColorStop(0.55, rgbaOf(col, 0.55 * fade));
    g.addColorStop(1, `rgba(255,255,255,${0.95 * fade})`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-7, -reach);
    ctx.lineTo(7, -reach);
    ctx.lineTo(3.4, 2);
    ctx.lineTo(0, 16);
    ctx.lineTo(-3.4, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${0.8 * fade})`;
    ctx.fillRect(-1.4, -reach, 2.8, reach + 10);
    ctx.restore();
  },

  /** 하늘에서 떨어지는 화살 한 발 */
  arrowFallFx(ctx, sx, e, k) {
    const col = e.color || '#d8ffe8';
    const fade = Math.max(0, 1 - k);
    const tail = 46;
    ctx.save();
    ctx.translate(sx, e.y + k * 120);
    ctx.rotate(0.22);
    ctx.globalAlpha = fade;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(0, -tail); ctx.lineTo(0, 6); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, 12); ctx.lineTo(-4, 3); ctx.lineTo(4, 3);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = rgbaOf(col, 0.5 * fade);
    ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(0, -tail); ctx.lineTo(0, 2); ctx.stroke();
    ctx.restore();
  },

  /** 낙하하는 별빛 유성 — 꼬리를 끄는 별 + 잔불 */
  meteorFallFx(ctx, sx, e, k) {
    const col = e.color || '#c8f0ff';
    const fade = Math.max(0, 1 - k);
    const r = (e.big ? 12 : 9) + 2;
    ctx.save();
    ctx.translate(sx, e.y);
    ctx.globalCompositeOperation = 'lighter';
    /* 꼬리 — 진행 반대 방향으로 길게 */
    const ang = Math.atan2(e.vy || 1, e.vx || 0);
    ctx.rotate(ang - Math.PI / 2);
    const tg = ctx.createLinearGradient(0, 0, 0, r * 10);
    tg.addColorStop(0, `rgba(255,255,255,${0.8 * fade})`);
    tg.addColorStop(0.14, rgbaOf(col, 0.6 * fade));
    tg.addColorStop(0.55, rgbaOf('#5fc8ff', 0.26 * fade));
    tg.addColorStop(1, rgbaOf('#5fc8ff', 0));
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, 0);
    ctx.lineTo(-r * 0.16, r * 10);
    ctx.lineTo(r * 0.16, r * 10);
    ctx.lineTo(r * 0.8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(-(ang - Math.PI / 2));
    /* 유성 본체 — 핵은 작게, 테두리는 청록으로 */
    const mg = ctx.createRadialGradient(0, 0, 0.5, 0, 0, r * 1.5);
    mg.addColorStop(0, '#ffffff');
    mg.addColorStop(0.38, rgbaOf(col, 0.85 * fade));
    mg.addColorStop(0.78, rgbaOf('#5fc8ff', 0.35 * fade));
    mg.addColorStop(1, rgbaOf('#5fc8ff', 0));
    ctx.fillStyle = mg;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = fade * 0.9;
    ctx.strokeStyle = '#bff2ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3 + k * 4;
      const d = r * (1.2 + (i % 3) * 0.5);
      pxRect(ctx, Math.cos(a) * d - 1.5, Math.sin(a) * d - 1.5, 3, 3, '#ffffff');
    }
    ctx.restore();
  },

  damageNumber(ctx, fx, sx) {
    const k = 1 - fx.life / fx.maxLife;
    const y = fx.y - k * 48;
    const alpha = fx.life < 0.25 ? fx.life / 0.25 : 1;
    /* 크리티컬: 튀어나오는 팝 + 금빛 광채 / 일반: 살짝만 */
    const pop = fx.crit
      ? 1 + Math.max(0, 0.32 - k * 1.6) * 1.35
      : 1 + Math.max(0, 0.22 - k * 2.2) * 0.5;
    const size = Math.round((fx.crit ? 34 : 22) * pop);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    if (fx.crit) {
      /* 뒤로 퍼지는 금빛 후광 */
      const glow = ctx.createRadialGradient(sx, y - 8, 2, sx, y - 8, 52 + k * 26);
      glow.addColorStop(0, `rgba(255,246,190,${0.55 * (1 - k)})`);
      glow.addColorStop(0.45, `rgba(255,190,60,${0.22 * (1 - k)})`);
      glow.addColorStop(1, 'rgba(255,160,20,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(sx, y - 10, 70 + k * 40, 40 + k * 24, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = `bold ${size}px ${NUM_FONT}`;
    ctx.lineWidth = fx.crit ? 7 : 5;
    ctx.strokeStyle = 'rgba(64,22,0,0.95)';
    ctx.strokeText(fx.text, sx, y);
    if (fx.crit) {
      const grad = ctx.createLinearGradient(0, y - size, 0, y + 4);
      grad.addColorStop(0, '#fffbe0');
      grad.addColorStop(0.42, '#ffe27a');
      grad.addColorStop(1, '#ff9a1e');
      ctx.fillStyle = grad;
      ctx.fillText(fx.text, sx, y);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.strokeText(fx.text, sx, y);
      /* CRITICAL! 리본 */
      ctx.font = `bold 15px ${NUM_FONT}`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(70,24,0,0.95)';
      ctx.strokeText('CRITICAL!', sx, y - size - 3);
      ctx.fillStyle = '#fff6c8';
      ctx.fillText('CRITICAL!', sx, y - size - 3);
      /* 좌우 별 반짝임 */
      ctx.globalAlpha = alpha * (1 - k);
      for (let i = 0; i < 4; i++) {
        const a = -0.9 + i * 0.6;
        const d = 28 + k * 34;
        pxRect(ctx, sx + Math.cos(a) * d - 2, y - 9 + Math.sin(a) * d - 2, 4, 4, '#fff3b0');
      }
    } else {
      ctx.fillStyle = fx.color || '#ff9a1e';
      ctx.fillText(fx.text, sx, y);
    }
    ctx.restore();
  },

  /* 크리티컬 강조 — 방사형 섬광 + 금빛 파편 + 이중 링 */
  critBurst(ctx, x, y, k, big) {
    ctx.save();
    const fade = Math.max(0, 1 - k);
    /* 중심 섬광 */
    ctx.globalAlpha = fade * 0.9;
    const g = ctx.createRadialGradient(x, y, 0, x, y, (big ? 66 : 46) * (0.5 + k * 1.4));
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.35, 'rgba(255,240,150,0.55)');
    g.addColorStop(1, 'rgba(255,170,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, (big ? 66 : 46) * (0.5 + k * 1.4), 0, Math.PI * 2);
    ctx.fill();
    /* 방사형 광선 */
    ctx.globalAlpha = fade * 0.85;
    ctx.strokeStyle = '#fff6c0';
    ctx.lineWidth = 3.2 * fade + 0.8;
    const rays = big ? 12 : 8;
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2 + 0.22;
      const r0 = 10 + k * 18;
      const r1 = r0 + (big ? 54 : 34) * (0.4 + hash01(i * 7.1) * 0.8);
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
      ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
      ctx.stroke();
    }
    /* 이중 링 */
    ctx.globalAlpha = fade * 0.8;
    ctx.strokeStyle = '#ffe89a';
    ctx.lineWidth = 3 * fade + 0.6;
    ctx.beginPath();
    ctx.arc(x, y, 12 + k * (big ? 62 : 44), 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = fade * 0.45;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(x, y, 6 + k * (big ? 46 : 30), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  },

  /* 장비 강화 성공 — 하늘로 치솟는 빛기둥 */
  lightPillar(ctx, x, y, k, color, thin) {
    const col = color || '#ffe06a';
    const fade = k < 0.18 ? k / 0.18 : Math.max(0, 1 - (k - 0.18) / 0.82);
    ctx.save();
    ctx.globalAlpha = fade * (thin ? 0.75 : 1);
    const w = (thin ? 9 : 26) + Math.sin(k * 22) * (thin ? 1.6 : 4);
    const top = y - (thin ? 150 : 300) - k * 46;
    const g = ctx.createLinearGradient(0, top, 0, y + 8);
    g.addColorStop(0, rgbaOf(col, 0));
    g.addColorStop(0.25, rgbaOf(col, 0.42));
    g.addColorStop(0.7, rgbaOf(col, 0.62));
    g.addColorStop(1, 'rgba(255,255,255,0.55)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.35, top);
    ctx.lineTo(x + w * 0.35, top);
    ctx.lineTo(x + w, y - 24);
    ctx.lineTo(x + w * 1.15, y + 8);
    ctx.lineTo(x - w * 1.15, y + 8);
    ctx.lineTo(x - w, y - 24);
    ctx.closePath();
    ctx.fill();
    /* 안쪽 흰 심 */
    ctx.globalAlpha = fade * 0.55;
    ctx.fillStyle = '#fffdf0';
    ctx.fillRect(x - 3.5, top + 40, 7, y - top - 34);
    /* 아래로 퍼지는 빛무리 */
    const baseR = thin ? 44 : 90;
    const base = ctx.createRadialGradient(x, y, 2, x, y, baseR + k * 40);
    base.addColorStop(0, 'rgba(255,250,214,' + (0.5 * fade) + ')');
    base.addColorStop(0.4, rgbaOf(col, 0.26 * fade));
    base.addColorStop(1, rgbaOf(col, 0));
    ctx.fillStyle = base;
    ctx.beginPath();
    ctx.ellipse(x, y, baseR + k * 40, (baseR + k * 40) * 0.38, 0, 0, Math.PI * 2);
    ctx.fill();
    /* 떠오르는 파편 */
    for (let i = 0; i < 14; i++) {
      const ph = hash01(i * 3.7);
      const px2 = x + (ph - 0.5) * 70 * (0.4 + k);
      const py2 = y - ((k * 1.6 + ph) % 1) * (210 + ph * 60);
      ctx.globalAlpha = fade * (0.4 + ph * 0.6);
      const s = 2 + ph * 2.6;
      pxRect(ctx, px2, py2, s, s, i % 3 === 0 ? '#ffffff' : col);
    }
    ctx.restore();
  },

  /* 강화 실패 — 부드러운 안심 물결 */
  sootheWave(ctx, x, y, k) {
    ctx.save();
    const fade = Math.max(0, 1 - k);
    for (let i = 0; i < 3; i++) {
      const kk = clamp(k * 1.2 - i * 0.16, 0, 1);
      ctx.globalAlpha = fade * 0.55 * (1 - i * 0.2);
      ctx.strokeStyle = i === 0 ? '#b9f2d0' : '#8fe0c0';
      ctx.lineWidth = 2.4 * (1 - kk) + 0.7;
      ctx.beginPath();
      ctx.ellipse(x, y - 6, 14 + kk * (54 + i * 16), 5 + kk * 15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = fade * 0.7;
    for (let i = 0; i < 8; i++) {
      const ph = hash01(i * 5.3);
      const px2 = x + Math.sin(ph * 6.28 + k * 3) * (16 + ph * 26);
      const py2 = y - 8 - ((k + ph) % 1) * 64;
      pixelCircle(ctx, px2, py2, 2.2, '#d8ffe8', 1.6);
    }
    ctx.restore();
  },

  /* 강화 성공 순간의 별 섬광 */
  impactStar(ctx, x, y, k, color) {
    ctx.save();
    const fade = Math.max(0, 1 - k);
    const col = color || '#fff2b0';
    ctx.globalAlpha = fade;
    ctx.translate(x, y);
    ctx.rotate(k * 0.5);
    ctx.fillStyle = col;
    const r = 10 + k * 26;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -r * 2.2);
      ctx.lineTo(r * 0.30, 0);
      ctx.lineTo(0, r * (1 - k) * 1.2);
      ctx.lineTo(-r * 0.30, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  },

  floatText(ctx, fx, sx) {
    const k = 1 - fx.life / fx.maxLife;
    ctx.save();
    ctx.globalAlpha = fx.life < 0.3 ? fx.life / 0.3 : 1;
    ctx.textAlign = 'center';
    ctx.font = `bold ${fx.size || 14}px ${FONT}`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(10,16,24,0.9)';
    ctx.strokeText(fx.text, sx, fx.y - k * 34);
    ctx.fillStyle = fx.color || '#ffffff';
    ctx.fillText(fx.text, sx, fx.y - k * 34);
    ctx.restore();
  },

  spark(ctx, sx, sy, r, alpha, color) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color || '#ffe9a8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  },

  /* 피격 스파크 파티클 — attr: physical / arrow / magic */
  hitBurst(ctx, x, y, k, big, attr) {
    const pal = HIT_ATTR[attr] || HIT_ATTR.physical;
    const n = big ? 9 : 6;
    const spread = big ? 34 : 22;
    ctx.save();
    /* 짧은 백색 플래시 */
    if (k < 0.5) {
      const fk = 1 - k / 0.5;
      ctx.globalAlpha = fk * 0.7;
      ctx.fillStyle = pal.flash;
      ctx.beginPath();
      ctx.ellipse(x, y, (big ? 26 : 17) * (1 - k * 0.5), (big ? 18 : 12) * (1 - k * 0.5), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // 중심 섬광
    ctx.globalAlpha = Math.max(0, 1 - k * 1.6);
    ctx.fillStyle = pal.core;
    pixelCircle(ctx, x, y, (big ? 11 : 7) * (1 - k), pal.core, 2);
    // 방사형 스파크
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + hash01(i + x) * 0.7;
      const d = spread * k * (0.5 + hash01(i * 3.3 + y) * 0.9);
      const px2 = x + Math.cos(a) * d;
      const py2 = y + Math.sin(a) * d;
      ctx.globalAlpha = Math.max(0, 1 - k);
      if (big && i % 2 === 0) {
        // 굵은 조각
        ctx.save();
        ctx.translate(px2, py2);
        ctx.rotate(a);
        pxRect(ctx, -1.5, -1, 6 * (1 - k) + 2, 2.4, pal.chunk);
        ctx.restore();
      } else {
        pxRect(ctx, px2 - 1.5, py2 - 1.5, 3, 3, big ? pal.spark : pal.chunk);
      }
    }
    // 충격 링
    ctx.globalAlpha = (1 - k) * 0.5;
    ctx.strokeStyle = pal.ring;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, (big ? 16 : 10) + k * (big ? 40 : 24), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  },

  /* 3타/스킬 잔상 초승달 */
  crescent(ctx, x, y, facing, k, big, step) {
    ctx.save();
    ctx.globalAlpha = (1 - k) * 0.8;
    const col = step === 3 ? ['#ffd0a0', '#ff7a4a'] : ['#fff0b0', '#ffc23c'];
    ctx.strokeStyle = col[0];
    ctx.lineWidth = (big ? 12 : 6) * (1 - k * 0.6);
    ctx.lineCap = 'round';
    const r = (big ? 44 : 32) + k * 20;
    const a0 = facing > 0 ? -0.85 : Math.PI + 0.85;
    const a1 = facing > 0 ? 0.85 : Math.PI - 0.85;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.72, 0, a0, a1, facing < 0);
    ctx.stroke();
    ctx.globalAlpha = (1 - k) * 0.5;
    ctx.strokeStyle = col[1];
    ctx.lineWidth = (big ? 6 : 3) * (1 - k);
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.88, r * 0.62, 0, a0, a1, facing < 0);
    ctx.stroke();
    ctx.restore();
  },

  /* 파워 슬래시 충격파 */
  powerWave(ctx, x, y, k, facing) {
    ctx.save();
    // 세로로 갈라지는 충격
    ctx.globalAlpha = (1 - k) * 0.9;
    const h = 42 + k * 40;
    ctx.strokeStyle = '#d8f6ff';
    ctx.lineWidth = 7 * (1 - k) + 2;
    ctx.beginPath();
    ctx.arc(x, y, 26 + k * 62, -1.25, 1.25, false);
    ctx.stroke();
    ctx.globalAlpha = (1 - k) * 0.6;
    ctx.strokeStyle = '#8fdcff';
    ctx.lineWidth = 15 * (1 - k) + 2;
    ctx.beginPath();
    ctx.arc(x, y, 20 + k * 54, -1.2, 1.2, false);
    ctx.stroke();
    // 기둥
    ctx.globalAlpha = (1 - k) * 0.4;
    ctx.fillStyle = '#eafcff';
    ctx.fillRect(x - 3, y - h, 6, h * 2);
    // 파편
    for (let i = 0; i < 7; i++) {
      const a = -1.2 + (i / 6) * 2.4;
      const d = (20 + k * 70) * (0.6 + hash01(i * 5.1 + x) * 0.6);
      ctx.globalAlpha = (1 - k) * 0.85;
      pxRect(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, 3, 3, i % 2 ? '#eafcff' : '#ffe9a0');
    }
    ctx.restore();
  },

  /* 킹슬라임 지면 강타 */
  slamImpact(ctx, x, y, k, big) {
    const R = big ? 1.35 : 1;
    ctx.save();
    // 충격 섬광 (초반)
    if (k < 0.3) {
      ctx.globalAlpha = (1 - k / 0.3) * 0.75;
      ctx.fillStyle = '#fff2c8';
      ctx.beginPath();
      ctx.ellipse(x, y - 6, 46 * R * (1 - k), 16 * R * (1 - k), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // 지면 충격 링 (두 겹)
    ctx.globalAlpha = Math.max(0, 1 - k * 1.15) * 0.95;
    ctx.strokeStyle = '#ffd9a0';
    ctx.lineWidth = 9 * (1 - k) + 2;
    ctx.beginPath();
    ctx.ellipse(x, y, 24 + k * 150 * R, 8 + k * 34 * R, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = Math.max(0, 1 - k * 1.3) * 0.6;
    ctx.strokeStyle = '#fff3c8';
    ctx.lineWidth = 3 * (1 - k) + 1;
    ctx.beginPath();
    ctx.ellipse(x, y, 14 + k * 105 * R, 5 + k * 22 * R, 0, 0, Math.PI * 2);
    ctx.stroke();

    // 솟구치는 바위 조각
    const n = big ? 9 : 6;
    for (let i = 0; i < n; i++) {
      const h1 = hash01(i * 7.7 + x);
      const dir = i % 2 === 0 ? 1 : -1;
      const dist = (big ? 110 : 82) * Math.min(1, k * 1.5) * (0.3 + h1 * 0.9);
      const rx = x + dir * dist;
      const rise = Math.sin(Math.min(1, k * 1.15) * Math.PI) * (big ? 54 : 38) * (0.5 + h1 * 0.7);
      const ry = y - 5 - rise;
      const s = (big ? 9 : 6.5) * (0.7 + h1 * 0.8);
      ctx.globalAlpha = Math.min(1, (1 - k) * 2.2);
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate((h1 - 0.5) * 3.2 * k);
      pxRect(ctx, -s / 2, -s * 0.75, s, s * 1.25, '#4f3d2a');
      pxRect(ctx, -s / 2 + 1, -s * 0.75 + 1, s * 0.55, s * 0.6, '#8a6a45');
      pxRect(ctx, -s / 2, s * 0.3, s, s * 0.28, '#332818');
      ctx.restore();
      // 돌 주변 먼지
      ctx.globalAlpha = Math.min(1, (1 - k) * 1.6) * 0.35;
      ctx.fillStyle = '#d8c8a8';
      ctx.beginPath();
      ctx.arc(rx, ry + 4, s * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    // 피어오르는 먼지
    for (let i = 0; i < 7; i++) {
      const h1 = hash01(i * 3.1 + y);
      const dir = i % 2 === 0 ? -1 : 1;
      ctx.globalAlpha = Math.max(0, 1 - k) * 0.35;
      ctx.fillStyle = '#e6d8bc';
      ctx.beginPath();
      ctx.arc(x + dir * (16 + k * (70 + h1 * 55) * R), y - 4 - k * (16 + h1 * 22), 7 + k * 15 * R, 0, Math.PI * 2);
      ctx.fill();
    }
    // 발밑 균열
    ctx.globalAlpha = Math.max(0, 1 - k) * 0.55;
    pxRect(ctx, x - 46 * R, y - 2, 92 * R, 2.5, '#3a2a18');
    pxRect(ctx, x - 22 * R, y + 3, 44 * R, 2, '#3a2a18');
    ctx.restore();
  },

  /* 레벨업: 금빛 빛기둥 + 상승 스파클 */
  levelUpFx(ctx, x, y, k, life) {
    const fade = life > 0.4 ? 1 : life / 0.4;
    ctx.save();
    // 빛기둥
    const w = 66 * (0.75 + 0.25 * Math.sin(k * Math.PI * 2));
    const top = y - 240;
    const g = ctx.createLinearGradient(0, top, 0, y);
    g.addColorStop(0, 'rgba(255,240,170,0)');
    g.addColorStop(0.28, `rgba(255,238,150,${0.22 * (1 - k * 0.5) * fade})`);
    g.addColorStop(0.75, `rgba(255,244,180,${0.42 * (1 - k * 0.45) * fade})`);
    g.addColorStop(1, `rgba(255,252,225,${0.62 * (1 - k * 0.4) * fade})`);
    ctx.fillStyle = g;
    ctx.fillRect(x - w / 2, top, w, y - top);
    // 중심 기둥
    ctx.globalAlpha = 0.5 * fade;
    ctx.fillStyle = '#fffbe0';
    ctx.fillRect(x - w * 0.16, top, w * 0.32, y - top);
    // 옆으로 흩어지는 빛줄기
    ctx.globalAlpha = 0.28 * fade;
    ctx.fillStyle = '#ffe9a0';
    for (let i = 0; i < 4; i++) {
      const off = (i - 1.5) * 12;
      ctx.fillRect(x + off - 1.5, top + 40, 3, y - top - 40);
    }
    ctx.globalAlpha = 1;

    // 상승 스파클
    for (let i = 0; i < 18; i++) {
      const h1 = hash01(i * 4.7 + x);
      const rise = k * (100 + h1 * 110);
      const px2 = x + Math.sin(h1 * 12 + k * 6) * (20 + h1 * 40);
      const py2 = y - 8 - rise;
      ctx.globalAlpha = fade * (1 - k) * (0.5 + h1 * 0.5);
      const s = 2 + h1 * 3.5;
      pxRect(ctx, px2, py2, s, s, i % 3 === 0 ? '#ffffff' : '#ffdf6a');
      if (i % 4 === 0) {
        pxRect(ctx, px2 - s, py2 + s * 0.5, s * 3, s * 0.5, '#fff2b0');
        pxRect(ctx, px2 + s * 0.4, py2 - s * 0.5, s * 0.5, s * 2, '#fff2b0');
      }
    }

    // 지면 금빛 링
    ctx.globalAlpha = (1 - k) * 0.85;
    ctx.strokeStyle = '#ffe9a0';
    ctx.lineWidth = 5 * (1 - k) + 1;
    ctx.beginPath();
    ctx.ellipse(x, y, 24 + k * 82, 7 + k * 22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = (1 - k) * 0.5;
    ctx.fillStyle = '#fff3c0';
    ctx.beginPath();
    ctx.ellipse(x, y, 18 + k * 46, 5 + k * 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // 폭발 파티클
    this.levelUpBurst(ctx, x, y - 40, k);

    // 텍스트
    ctx.globalAlpha = fade;
    ctx.textAlign = 'center';
    const scale = 1 + Math.sin(Math.min(1, k * 2) * Math.PI) * 0.18;
    ctx.translate(x, y - 100 - k * 30);
    ctx.scale(scale, scale);
    ctx.font = `bold 30px ${NUM_FONT}`;
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#5a3200';
    ctx.strokeText('LEVEL UP!', 0, 0);
    ctx.fillStyle = '#ffe06a';
    ctx.fillText('LEVEL UP!', 0, 0);
    ctx.restore();
  },

  levelUpBurst(ctx, sx, sy, k) {
    ctx.save();
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + k * 2.2;
      const r = 18 + k * 96;
      ctx.globalAlpha = (1 - k) * 0.9;
      const w = 5 * (1 - k) + 2;
      pxRect(ctx, sx + Math.cos(a) * r, sy + Math.sin(a) * r, w, w, i % 3 === 0 ? '#fff6b0' : '#ffd24a');
    }
    ctx.restore();
  }
};
