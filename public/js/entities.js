'use strict';

/* ============================================================
   단풍 RPG — 맵 데이터 / 플레이어 / 몬스터 / 드롭
   ============================================================ */

const GRAV = 1950;
const MAX_FALL = 950;
const MOVE_SPEED = 236;
const ACCEL = 1750;
const FRICTION = 2500;
const JUMP_V = -650;
const JUMP2_V = -545;
const COMBO_WINDOW = 0.4;

/* ============================================================
   v40 — 전투 손맛 강화: 회피 대시 · 연속 콤보 · 상태이상 · 엘리트 몬스터
   ============================================================ */
/* 회피 대시 — 전방 급속 이동 + 짧은 무적 + 잔상 */
const DODGE_TIME = 0.24;      // 대시 지속(초)
const DODGE_SPEED = 780;      // 대시 속도(px/s)
const DODGE_INVULN = 0.3;     // 무적 프레임(초)
const DODGE_CD = 1.4;         // 쿨타임(초)
const DODGE_GHOST_GAP = 0.07; // 잔상 간격(초) → 0.24초 동안 3~4겹

/* 연속 콤보 — 3.5초 안에 때릴 때마다 쌓인다 */
const COMBO_HOLD = 3.5;
const COMBO_TIERS = [
  { at: 10, dmg: 0.05, drop: 0 },
  { at: 25, dmg: 0.10, drop: 0.10 },
  { at: 50, dmg: 0.15, drop: 0.20 }
];

/* 상태이상 — 직업 스킬이 남기는 효과 (보스는 지속시간·피해 절반) */
const STATUS_KINDS = {
  stun:    { name: '기절', short: '기절', color: '#ffe066', dark: '#8a6a00', dur: 1.2 },
  slow:    { name: '둔화', short: '둔화', color: '#8fd8ff', dark: '#1d4a66', dur: 2.5, mul: 0.45 },
  freeze:  { name: '빙결', short: '빙결', color: '#bfe8ff', dark: '#1b3f5c', dur: 2.2, mul: 0.12 },
  burn:    { name: '화상', short: '화상', color: '#ff9a3a', dark: '#6b2a00', dur: 3.0 },
  bleed:   { name: '출혈', short: '출혈', color: '#ff5a6a', dark: '#5c0d14', dur: 3.0 },
  defdown: { name: '방어 붕괴', short: '방어↓', color: '#c8a8ff', dark: '#3a2360', dur: 6.0, amp: 0.3 }
};
const STATUS_DOT_GAP = 0.5;   // 지속 피해 간격(초)

/* 필드 엘리트 — 일반 몬스터 스폰 시 확률적으로 등장 */
const MONSTER_ELITE = {
  chance: 0.11,
  hp: 2.2,
  atk: 1.3,
  scale: 1.15,
  exp: 3,
  meso: 3
};

const MONSTER_TYPES = {
  slime: { name: '초록 슬라임', hp: 26, exp: 9, dmg: 6, speed: 24, w: 45, h: 39, meso: [6, 14], potion: 0.16 },
  mushroom: { name: '주황버섯', hp: 48, exp: 16, dmg: 10, speed: 32, w: 51, h: 63, meso: [12, 24], potion: 0.2 },
  pig: { name: '리본돼지', hp: 80, exp: 26, dmg: 14, speed: 46, w: 69, h: 54, meso: [18, 34], potion: 0.26 },
  star_sprite: {
    name: '별빛 정령', hp: 112, exp: 34, dmg: 16, speed: 54, w: 51, h: 60, meso: [24, 44], potion: 0.28,
    ranged: { cd: 2.6, speed: 300, dmg: 13 }
  },
  crystal_golem: { name: '수정 골렘', hp: 235, exp: 52, dmg: 21, speed: 30, w: 81, h: 87, meso: [40, 72], potion: 0.34 },
  mist_crab: { name: '안개 소라게', hp: 155, exp: 42, dmg: 18, speed: 38, w: 66, h: 51, meso: [28, 50], potion: 0.24 },
  wraith_sailor: {
    name: '망령 선원', hp: 200, exp: 50, dmg: 20, speed: 54, w: 60, h: 87, meso: [34, 58], potion: 0.28,
    ranged: { cd: 2.8, speed: 260, dmg: 16 }
  },
  /* ---------- 3차: 구름 위의 단풍 길 · 잊혀진 시계탑 ---------- */
  cloud_spirit: {
    name: '구름 정령', hp: 275, exp: 74, dmg: 25, speed: 48, w: 63, h: 57, meso: [44, 78], potion: 0.32,
    ranged: { cd: 2.3, speed: 310, dmg: 19 }
  },
  sky_knight: {
    name: '하늘 기사', hp: 380, exp: 96, dmg: 30, speed: 54, w: 69, h: 84, meso: [56, 96], potion: 0.34
  },
  clock_doll: {
    name: '태엽 인형', hp: 450, exp: 112, dmg: 32, speed: 42, w: 60, h: 84, meso: [62, 108], potion: 0.34,
    ranged: { cd: 2.6, speed: 300, dmg: 24 }
  },
  clock_guard: {
    name: '시계탑 수호병', hp: 660, exp: 152, dmg: 40, speed: 34, w: 81, h: 99, meso: [80, 140], potion: 0.38
  },
  /* 4단계 — 보스 4종은 그려지는 체격에 맞춰 히트박스도 크게 (판정은 그림보다 살짝 안쪽) */
  boss: {
    name: '킹슬라임', hp: 1000, exp: 480, dmg: 24, speed: 58, w: 178, h: 152,
    meso: [0, 0], potion: 0, boss: true
  },
  boss2: {
    name: '별빛 수호자 아르카', hp: 1950, exp: 980, dmg: 31, speed: 52, w: 118, h: 202,
    meso: [0, 0], potion: 0, boss: true, tier: 2
  },
  boss3: {
    name: '유령 선장 루카', hp: 2900, exp: 1500, dmg: 33, speed: 48, w: 126, h: 214,
    meso: [0, 0], potion: 0, boss: true, tier: 3
  },
  boss4: {
    name: '시간의 수호자 크로노스', hp: 6000, exp: 3200, dmg: 46, speed: 50, w: 134, h: 218,
    meso: [0, 0], potion: 0, boss: true, tier: 4, raid: true
  },
  /* 2단계 — 거점 수호 보스 3종 (라테일풍 2.2~2.9배 체격) */
  boss_water: {
    name: '수문지기 골잠이', hp: 2400, exp: 1180, dmg: 30, speed: 34, w: 158, h: 164,
    meso: [0, 0], potion: 0, boss: true, tier: 2
  },
  boss_whale: {
    name: '안개고래 등불등', hp: 3400, exp: 1560, dmg: 33, speed: 44, w: 156, h: 132,
    meso: [0, 0], potion: 0, boss: true, tier: 3
  },
  boss_mail: {
    name: '봉투지기 호롱', hp: 3000, exp: 1420, dmg: 32, speed: 42, w: 196, h: 156,
    meso: [0, 0], potion: 0, boss: true, tier: 3
  }
};

/* ---------------- 장비 아이템 ---------------- */
const ITEMS = {
  wood_sword: {
    name: '수련자의 목검', slot: 'weapon', atk: 7, hp: 0, rare: 0, kind: 'sword', icon: 'sword_wood',
    desc: '처음 배우는 사람이 드는 나무 검. 가볍고 다루기 쉬워요.'
  },
  maple_hat: {
    name: '단풍 나뭇잎 모자', slot: 'hat', atk: 1, hp: 25, rare: 0, icon: 'hat_maple',
    desc: '단풍잎을 엮어 만든 모자. 쓰고 있으면 왠지 기분이 좋아져요.'
  },
  steel_sword: {
    name: '강철 롱소드', slot: 'weapon', atk: 16, hp: 0, rare: 1, kind: 'sword', icon: 'sword_steel',
    desc: '길고 묵직한 강철 검. 사거리가 한 뼘 더 길어요.'
  },
  mush_hat: {
    name: '버섯 모자', slot: 'hat', atk: 2, hp: 45, rare: 1, icon: 'hat_mushroom',
    desc: '버섯 갓으로 만든 푹신한 모자. 머리가 편해요.'
  },
  flame_sword: {
    name: '작열의 대검', slot: 'weapon', atk: 30, hp: 10, rare: 2, kind: 'sword', icon: 'sword_flame',
    desc: '불꽃이 타오르는 거대한 검. 보스 심장에서 나왔어요.'
  },
  king_crown: {
    name: '킹슬라임의 왕관', slot: 'hat', atk: 8, hp: 50, rare: 2, icon: 'hat_crown',
    desc: '킹슬라임이 쓰고 있던 왕관. 쓰고 있으면 왠지 왕이 된 기분이에요.'
  },
  pearl_sword: {
    name: '진주 단풍검', slot: 'weapon', atk: 22, hp: 10, rare: 2, kind: 'sword', icon: 'sword_pearl', craftOnly: true,
    desc: '빛나는 진주를 박아 만든 검. 강철 롱소드보다 단단하고 날카로워요.'
  },
  guardian_hat: {
    name: '단풍 수호자 모자', slot: 'hat', atk: 4, hp: 55, rare: 2, icon: 'hat_guardian', craftOnly: true,
    desc: '단풍잎과 진주로 엮은 수호자 모자. 지키는 사람에게 힘을 줘요.'
  },
  starlight_sword: {
    name: '별빛 대검', slot: 'weapon', atk: 40, hp: 15, rare: 2, kind: 'sword', icon: 'sword_star',
    desc: '별빛 수호자 심장에서 벼려 낸 대검. 밤하늘 빛이 날을 따라 흘러요.'
  },
  star_crown: {
    name: '별빛 수호자의 관', slot: 'hat', atk: 10, hp: 70, rare: 2, icon: 'hat_star',
    desc: '별이 잠든 제단 수호자가 쓰던 관. 쓰면 별빛이 감싸 줘요.'
  },
  tide_sword: {
    name: '조류의 커틀러스', slot: 'weapon', atk: 34, hp: 10, rare: 2, kind: 'sword', icon: 'sword_tide',
    desc: '밀물과 썰물의 빛을 품은 검. 안개 속에서도 길을 가리켜요.'
  },
  captain_hat: {
    name: '유령 선장의 모자', slot: 'hat', atk: 9, hp: 80, rare: 2, icon: 'hat_captain',
    desc: '오래된 항해 기억이 남은 모자. 이제 선장은 노래를 지켜요.'
  },
  archer_hunter_bow: {
    name: '사냥꾼의 단궁', slot: 'weapon', atk: 9, hp: 0, rare: 0, job: 'archer', kind: 'bow',
    icon: 'bow_hunter', price: 900, desc: '처음 활을 잡은 궁수가 쓰는 짧은 활. 가볍고 시위가 부드러워요.'
  },
  archer_wind_bow: {
    name: '바람의 장궁', slot: 'weapon', atk: 18, hp: 0, rare: 1, job: 'archer', kind: 'bow',
    icon: 'bow_wind', price: 2600, desc: '바람을 타서 화살이 더 멀리 날아가요.'
  },
  archer_star_bow: {
    name: '별빛 활', slot: 'weapon', atk: 28, hp: 0, rare: 2, job: 'archer', kind: 'bow',
    icon: 'bow_star', price: 6500, desc: '별빛을 시위에 걸어 쏘는 활. 밤하늘 빛이 화살을 감싸요.'
  },
  mage_apprentice_staff: {
    name: '수련자의 지팡이', slot: 'weapon', atk: 8, hp: 0, rare: 0, job: 'mage', kind: 'staff',
    icon: 'staff_train', price: 800, desc: '수련 마법사가 처음 쥐는 나무 지팡이예요.'
  },
  mage_maple_wand: {
    name: '단풍 마법봉', slot: 'weapon', atk: 17, hp: 0, rare: 1, job: 'mage', kind: 'staff',
    icon: 'staff_maple', price: 2400, desc: '단풍잎 무늬가 새겨진 마법봉. 불꽃 같은 빛이 맺혀요.'
  },
  mage_starlight_staff: {
    name: '별빛 대스태프', slot: 'weapon', atk: 30, hp: 0, rare: 2, job: 'mage', kind: 'staff',
    icon: 'staff_star', price: 6500, desc: '별빛 수정이 박힌 대스태프. 원소가 길게 흘러요.'
  },
  /* ---------- 3-1단계: 장신구 (반지 · 망토) ----------
     opt = 특수 옵션. 실제 전투·이동·쿨타임에 반영된다.
       crit(치명타 확률 +%p) · critDmg(치명타 피해 +%) · move(이동속도 +%)
       cdr(스킬 쿨타임 -%) · killHp/ killMp(처치 시 회복) · def(받는 피해 -%) */
  ring_maple: {
    name: '단풍 반지', slot: 'ring', atk: 2, hp: 0, rare: 1, icon: 'ring_maple', price: 1800,
    opt: { crit: 0.04, critDmg: 0.10 },
    desc: '단풍잎을 얇게 벼려 새겨 넣은 반지. 손끝이 조금 더 날카로워져요.'
  },
  ring_pearl: {
    name: '진주 반지', slot: 'ring', atk: 3, hp: 20, rare: 2, icon: 'ring_pearl', craftOnly: true,
    opt: { crit: 0.06, critDmg: 0.20, killMp: 6 },
    desc: '진주를 물려 만든 반지. 숨을 고르면 마력이 따라와요.'
  },
  ring_star: {
    name: '별빛 반지', slot: 'ring', atk: 5, hp: 25, rare: 2, icon: 'ring_star',
    opt: { crit: 0.09, critDmg: 0.25 },
    desc: '별이 잠든 제단의 빛을 담은 반지. 치명타가 별처럼 터져요.'
  },
  cape_traveler: {
    name: '여행자의 망토', slot: 'cape', atk: 0, hp: 15, rare: 1, icon: 'cape_traveler', price: 1400,
    opt: { move: 0.08 },
    desc: '바람을 등지는 가벼운 망토. 걸음이 한결 가벼워요.'
  },
  cape_guardian: {
    name: '수호자의 망토', slot: 'cape', atk: 1, hp: 60, rare: 2, icon: 'cape_guardian',
    opt: { def: 0.06, killHp: 15 },
    desc: '킹슬라임의 숲을 지키던 수호자 망토. 쓰러뜨린 적의 기운으로 상처가 아물어요.'
  },
  cape_tide: {
    name: '조류의 망토', slot: 'cape', atk: 2, hp: 30, rare: 2, icon: 'cape_tide', craftOnly: true,
    opt: { cdr: 0.10, killMp: 8 },
    desc: '밀물과 썰물의 결을 수놓은 망토. 쏟아내는 기술이 조금 더 빨리 돌아와요.'
  },
  /* ---------- 2단계: 인연 선물 장신구 (거점 수호자 첫 정화) ---------- */
  tag_return: {
    name: '귀항 등패', slot: 'cape', atk: 2, hp: 30, rare: 2, icon: 'cape_tide',
    opt: { def: 0.04, move: 0.02 },
    desc: '노을이 건넨 등패. 안개 속에서도 돌아올 쪽을 잃지 않아요.'
  },
  ring_return: {
    name: '반송끈 반지', slot: 'ring', atk: 3, hp: 10, rare: 2, icon: 'ring_star',
    opt: { killMp: 8 },
    desc: '이솔이 엮어 준 반송끈 반지. 편지가 돌아오듯 마력이 천천히 돌아와요.'
  },
  /* ---------- 3차: 협동 레이드 세트 「시간의 수호자」 ---------- */
  chrono_sword: {
    name: '시간의 수호자 대검', slot: 'weapon', atk: 54, hp: 30, rare: 3, kind: 'sword', icon: 'sword_chrono',
    set: 'chrono', raidOnly: true,
    desc: '크로노스의 모래시계 심장에서 벼려 낸 대검. 한 번 베면 잠깐 시간이 멈춰요.'
  },
  chrono_hat: {
    name: '시간의 수호자 관', slot: 'hat', atk: 14, hp: 95, rare: 3, icon: 'hat_chrono',
    set: 'chrono', raidOnly: true,
    desc: '시계 태엽을 엮어 만든 관. 쓰면 초침 소리가 아주 느리게 들려요.'
  },
  chrono_ring: {
    name: '시간의 반지', slot: 'ring', atk: 7, hp: 35, rare: 3, icon: 'ring_chrono',
    set: 'chrono', raidOnly: true,
    opt: { crit: 0.08, cdr: 0.06 },
    desc: '안쪽에 작은 시계판이 새겨진 반지. 쏟아내는 기술이 조금 빨리 돌아와요.'
  },
  chrono_cape: {
    name: '시간의 망토', slot: 'cape', atk: 3, hp: 80, rare: 3, icon: 'cape_chrono',
    set: 'chrono', raidOnly: true,
    opt: { def: 0.06, move: 0.06 },
    desc: '별빛 모래가 흐르는 망토. 한 걸음 내딛는 순간이 한 박자 길어져요.'
  }
};

/* 장비 세트 — 같은 set id를 2개/4개 착용하면 효과가 켜진다 */
const ITEM_SETS = {
  chrono: {
    id: 'chrono', name: '시간의 수호자', color: '#ffe6a0',
    pieces: ['chrono_sword', 'chrono_hat', 'chrono_ring', 'chrono_cape'],
    bonuses: [
      { need: 2, text: '공격력 +12 · 최대HP +60', bonus: { atk: 12, hp: 60 } },
      { need: 4, text: '스킬 쿨타임 -12% · 받는 피해 -8% · 치명타 +6%p', bonus: { cdr: 0.12, def: 0.08, crit: 0.06 } }
    ]
  }
};

/* 장비 슬롯 — 무기 · 모자 · 반지 · 망토 */
const EQUIP_SLOTS = ['weapon', 'hat', 'ring', 'cape'];
/** 세트별로 지금 켜진 효과 (없으면 빈 배열) */
function setBonusesFor(pieces) {
  const out = [];
  for (const id of Object.keys(ITEM_SETS)) {
    const set = ITEM_SETS[id];
    const n = (pieces || []).filter(p => set.pieces.includes(p)).length;
    for (const b of set.bonuses) {
      if (n >= b.need) out.push(Object.assign({ set: id, need: b.need, text: b.text }, b.bonus));
    }
  }
  return out;
}
const EQUIP_SLOT_LABEL = { weapon: '무기', hat: '모자', ring: '반지', cape: '망토' };
/* 특수 옵션 표시 이름 */
const OPT_KIND = {
  crit: { name: '치명타 확률', kind: 'pCT' },
  critDmg: { name: '치명타 피해', kind: 'pCT' },
  move: { name: '이동속도', kind: 'pCT' },
  cdr: { name: '스킬 쿨타임', kind: 'cdr' },
  def: { name: '받는 피해', kind: 'def' },
  killHp: { name: '처치 시 HP', kind: 'flat' },
  killMp: { name: '처치 시 MP', kind: 'flat' }
};

/** 특수 옵션 한 줄 표기 — 툴팁·카드 공통 */
function optText(opt) {
  if (!opt) return '';
  const parts = [];
  for (const k of Object.keys(OPT_KIND)) {
    const v = Number(opt[k]) || 0;
    if (!v) continue;
    const meta = OPT_KIND[k];
    if (meta.kind === 'pCT') parts.push(`${meta.name} +${Math.round(v * 100)}%`);
    else if (meta.kind === 'cdr') parts.push(`${meta.name} -${Math.round(v * 100)}%`);
    else if (meta.kind === 'def') parts.push(`${meta.name} -${Math.round(v * 100)}%`);
    else parts.push(`${meta.name} +${Math.round(v)}`);
  }
  return parts.join(' · ');
}

/* ---------------- 3단계: 재료 · 요리 · 제작 ---------------- */
const MATERIALS = {
  herb: { name: '약초', short: '약초', color: '#7fe07a', icon: 'mat_herb', desc: '들판에서 캐는 향긋한 약초' },
  maple_berry: { name: '단풍 열매', short: '단풍 열매', color: '#ff8a5a', icon: 'mat_berry', desc: '단풍나무에 맺힌 새콤한 열매' },
  slime_gel: { name: '슬라임 방울', short: '슬라임 방울', color: '#9ef07a', icon: 'mat_gel', desc: '초록 슬라임이 떨어뜨린 말랑한 방울' },
  mush_cap: { name: '주황버섯 갓', short: '버섯 갓', color: '#ffb04a', icon: 'mat_cap', desc: '주황버섯의 쫄깃한 갓' },
  ribbon: { name: '리본 조각', short: '리본 조각', color: '#ff9ad5', icon: 'mat_ribbon', desc: '리본돼지의 빨간 리본 조각' },
  carp: { name: '붕어', short: '붕어', color: '#c9c07a', icon: 'mat_carp', desc: '단풍 연못에서 흔히 잡히는 붕어' },
  rainbow_trout: { name: '무지개 송어', short: '무지개 송어', color: '#8fd8ff', icon: 'mat_trout', desc: '비늘에 무지개빛이 도는 송어' },
  golden_carp: { name: '황금 잉어', short: '황금 잉어', color: '#ffd84a', icon: 'mat_goldfish', desc: '연못의 전설. 황금빛으로 빛난다' },
  pearl: { name: '빛나는 진주', short: '진주', color: '#e8fbff', icon: 'mat_pearl', desc: '물속에서 빛나는 진주' },
  star_shard: { name: '별빛 조각', short: '별빛 조각', color: '#b6c8ff', icon: 'mat_star', desc: '별빛 단풍 고원에 떨어진 별의 파편. 장비 강화에 써요' },
  fog_shell: { name: '안개 조가비', short: '안개 조가비', color: '#c4e8e5', icon: 'mat_shell', desc: '해안의 안개가 맺힌 조가비. 안쪽에서 낮은 노래가 들려요' },
  /* 2단계 — 거점 재료 (잔뿌리골 · 물때포구 · 구름 정거장) */
  reed_fiber: { name: '갈대 섬유', short: '갈대 섬유', color: '#c8d88a', icon: 'mat_herb', desc: '잔뿌리골 갈대를 벗겨 낸 단단한 섬유. 배수로를 엮는 데 써요' },
  tide_glass: { name: '물때 유리', short: '물때 유리', color: '#93d8cf', icon: 'mat_shell', desc: '썰물이 남긴 유리 조각. 물때 자국이 파도처럼 겹쳐 있어요' },
  envelope_paper: { name: '봉투 종이', short: '봉투 종이', color: '#f0e2c8', icon: 'mat_star', desc: '바람우편정거장에 날아온 봉투의 종이. 아직 주소가 남아 있어요' },
  ghost_coin: { name: '유령 동전', short: '유령 동전', color: '#c4d8ff', icon: 'mat_ghost_coin', desc: '난파선의 오래된 동전. 표면에 선원의 이름이 새겨져 있어요' },
  sea_glass: { name: '바다 유리', short: '바다 유리', color: '#83d9d0', icon: 'mat_sea_glass', desc: '파도에 닳아 둥글어진 유리 조각. 푸른빛이 은은해요' },
  drift_score: { name: '표류 악보', short: '표류 악보', color: '#ffe2a1', icon: 'mat_score', desc: '바다에서 건져 올린 악보. 조류의 뱃노래가 적혀 있어요' },
  cloud_veil: { name: '구름 베일', short: '구름 베일', color: '#d8f2ff', icon: 'mat_veil', desc: '구름 정령이 흘리는 부드러운 천 조각. 손에 잡히지 않을 만큼 가벼워요' },
  gear_cog: { name: '태엽 톱니', short: '태엽 톱니', color: '#e2b45a', icon: 'mat_cog', desc: '시계탑의 인형과 수호병에게서 떨어진 작은 톱니바퀴' },
  time_shard: { name: '시간의 파편', short: '시간의 파편', color: '#ffe6a0', icon: 'mat_time', desc: '멈춘 순간이 굳어 생긴 파편. 들여다보면 초침이 아주 느리게 움직여요' },
  /* 3번 — 텃밭 작물 (씨앗을 심어 수확) */
  maple_strawberry: { name: '단풍 딸기', short: '단풍 딸기', color: '#ff6a7a', icon: 'crop_strawberry', desc: '단풍잎 모양으로 붉게 익은 딸기. 향이 달아요' },
  golden_mushroom: { name: '황금 버섯', short: '황금 버섯', color: '#ffc23a', icon: 'crop_goldmush', desc: '텃밭에서 노랗게 피어난 버섯. 갓에 금빛이 돌아요' },
  starlight_herb: { name: '별빛 허브', short: '별빛 허브', color: '#b6c8ff', icon: 'crop_starherb', desc: '밤에 은은히 빛나는 허브. 차로 우려내면 마음이 가라앉아요' },
  rainbow_turnip: { name: '무지개 순무', short: '무지개 순무', color: '#c58cff', icon: 'crop_turnip', desc: '결이 무지갯빛으로 도는 순무. 아삭하고 달아요' },
  /* 3번 — 시간대별 희귀 어종 */
  ember_koi: { name: '노을 잉어', short: '노을 잉어', color: '#ff8a4a', icon: 'mat_emberkoi', desc: '해 질 무렵에만 연못에 오르는 잉어. 비늘이 노을빛이에요' },
  mist_ray: { name: '안개 가오리', short: '안개 가오리', color: '#a8d8e8', icon: 'mat_mistray', desc: '안개 해안의 물안개 속을 미끄러지는 가오리' },
  moon_eel: { name: '달빛 장어', short: '달빛 장어', color: '#9fb8ff', icon: 'mat_mooneel', desc: '달이 뜬 밤에만 해안에 나타나는 은빛 장어' }
};

/* 요리·제작품: 먹으면 버프가 걸리는 음식 (FOODS) */
const FOODS = {
  grilled_carp: {
    name: '붕어구이', icon: 'dish_fish', color: '#ffb45a',
    heal: { hp: 60 }, buffs: [{ kind: 'atk', value: 5, time: 60 }],
    desc: 'HP 60 회복 · 60초 공격력 +5'
  },
  mushroom_stew: {
    name: '버섯 스튜', icon: 'dish_stew', color: '#ffd08a',
    heal: { hp: 40, mp: 25 }, buffs: [{ kind: 'maxhp', value: 30, time: 90 }, { kind: 'def', value: 0.15, time: 90 }],
    desc: 'HP 40·MP 25 회복 · 90초 최대HP +30, 받는 피해 -15%'
  },
  golden_carp_sashimi: {
    name: '황금 잉어 회', icon: 'dish_sashimi', color: '#ffe06a',
    heal: { hp: 80 }, buffs: [{ kind: 'atk', value: 12, time: 60 }, { kind: 'crit', value: 0.18, time: 60 }],
    desc: 'HP 80 회복 · 60초 공격력 +12, 크리티컬 +18%p'
  },
  /* 3번 — 텃밭 작물 · 희귀 어종 고급 요리 */
  maple_strawberry_pie: {
    name: '단풍 딸기 파이', icon: 'dish_pie', color: '#ff8a9a',
    heal: { hp: 90 }, buffs: [{ kind: 'atk', value: 14, time: 90 }, { kind: 'exp', value: 0.10, time: 90 }],
    desc: 'HP 90 회복 · 90초 공격력 +14, 경험치 +10%'
  },
  mushroom_cream_soup: {
    name: '버섯 크림 수프', icon: 'dish_cream', color: '#ffd08a',
    heal: { hp: 70, mp: 40 }, buffs: [{ kind: 'maxhp', value: 60, time: 120 }, { kind: 'def', value: 0.18, time: 120 }],
    desc: 'HP 70·MP 40 회복 · 120초 최대HP +60, 받는 피해 -18%'
  },
  starlight_herb_tea: {
    name: '별빛 허브차', icon: 'dish_tea', color: '#b6c8ff',
    heal: { mp: 60 }, buffs: [{ kind: 'move', value: 0.12, time: 120 }, { kind: 'drop', value: 0.10, time: 120 }],
    desc: 'MP 60 회복 · 120초 이동속도 +12%, 드롭률 +10%'
  },
  moon_eel_grill: {
    name: '달빛 장어 구이', icon: 'dish_eel', color: '#9fb8ff',
    heal: { hp: 85 }, buffs: [{ kind: 'crit', value: 0.12, time: 90 }, { kind: 'atk', value: 8, time: 90 }],
    desc: 'HP 85 회복 · 90초 크리티컬 +12%p, 공격력 +8'
  },
  rainbow_turnip_salad: {
    name: '무지개 순무 샐러드', icon: 'dish_salad', color: '#c58cff',
    heal: { hp: 50, mp: 30 }, buffs: [{ kind: 'exp', value: 0.15, time: 150 }, { kind: 'drop', value: 0.15, time: 150 }],
    desc: 'HP 50·MP 30 회복 · 150초 경험치 +15%, 드롭률 +15%'
  }
};

const BUFF_KIND = {
  atk: { name: '공격력', color: '#ffb45a' },
  maxhp: { name: '최대HP', color: '#7ef29a' },
  def: { name: '방어', color: '#8fc4ff' },
  crit: { name: '크리티컬', color: '#ffd84a' },
  exp: { name: '경험치', color: '#a8f0b8' },
  drop: { name: '드롭', color: '#ffe06a' },
  move: { name: '이동속도', color: '#8fd8ff' }
};

/* 마을 모닥불 업그레이드. cost는 해당 단계로 올라갈 때 지불한다.
   v14 — 모닥불은 휴식 버프뿐 아니라 '영구 기본 스펙'도 올린다 (내실 성장의 한 축) */
const TOWN_UPGRADES = {
  1: { lv: 1, name: '기본 모닥불', cost: 0,
    bonus: { atk: 0, hp: 0 },
    benefit: '모닥불을 피우면 HP가 회복된다' },
  2: { lv: 2, name: '온기 어린 모닥불', cost: 1500,
    bonus: { atk: 4, hp: 25 },
    benefit: '영구 공격력 +4 · 최대HP +25 / 휴식 시 공격력 +6 · 120초' },
  3: { lv: 3, name: '빛나는 모닥불 광장', cost: 4000,
    bonus: { atk: 8, hp: 55 },
    benefit: '영구 공격력 +8 · 최대HP +55 / 휴식 시 공격력 +10 · 최대HP +40 · 180초' }
};

function normalizeTown(raw) {
  const value = raw && typeof raw === 'object' && !Array.isArray(raw) ? Number(raw.lv) : 1;
  const lv = Number.isFinite(value) ? Math.max(1, Math.min(3, Math.floor(value))) : 1;
  return { lv };
}

const Town = {
  level(p) { return normalizeTown(p && p.town).lv; },
  next(p) {
    const lv = this.level(p);
    return lv < 3 ? TOWN_UPGRADES[lv + 1] : null;
  },
  canUpgrade(p) {
    const next = this.next(p);
    return !!(p && next && Number(p.meso) >= next.cost);
  },
  upgrade(p) {
    const next = this.next(p);
    if (!p || !next || Number(p.meso) < next.cost) return false;
    p.meso -= next.cost;
    p.town = { lv: next.lv };
    return true;
  },
  restBuff(levelOrPlayer) {
    const lv = typeof levelOrPlayer === 'number'
      ? normalizeTown({ lv: levelOrPlayer }).lv : this.level(levelOrPlayer);
    if (lv === 2) return [{ kind: 'atk', value: 6, time: 120, name: '모닥불의 온기', color: '#ffb45a' }];
    if (lv === 3) return [
      { kind: 'atk', value: 10, time: 180, name: '모닥불의 온기', color: '#ffb45a' },
      { kind: 'maxhp', value: 40, time: 180, name: '모닥불의 온기', color: '#7ef29a' }
    ];
    return [];
  },
  /** 모닥불 단계의 영구 보너스 (레벨 1~3) */
  bonus(levelOrPlayer) {
    const lv = typeof levelOrPlayer === 'number'
      ? normalizeTown({ lv: levelOrPlayer }).lv : this.level(levelOrPlayer);
    const up = TOWN_UPGRADES[lv] || TOWN_UPGRADES[1];
    return up.bonus || { atk: 0, hp: 0 };
  }
};

/* 은동이 꾸미기 아이템 — 가격은 상점 구매 비용(메소). */
const PET_SLOTS = ['head', 'face', 'neck'];
const PET_COSMETICS = {
  maple_scarf: { id: 'maple_scarf', name: '단풍 스카프', slot: 'neck', price: 450 },
  golden_crown: { id: 'golden_crown', name: '황금 왕관', slot: 'head', price: 1200 },
  adventurer_goggles: { id: 'adventurer_goggles', name: '모험가 고글', slot: 'face', price: 750 },
  sprout_hairpin: { id: 'sprout_hairpin', name: '새싹 머리핀', slot: 'head', price: 300 }
};

function normalizePetCos(raw) {
  const out = { owned: [], equip: { head: null, face: null, neck: null } };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  if (Array.isArray(raw.owned)) {
    for (const id of raw.owned) {
      if (PET_COSMETICS[id] && !out.owned.includes(id)) out.owned.push(id);
    }
  }
  const src = raw.equip && typeof raw.equip === 'object' && !Array.isArray(raw.equip) ? raw.equip : {};
  for (const slot of PET_SLOTS) {
    const id = src[slot];
    if (PET_COSMETICS[id] && PET_COSMETICS[id].slot === slot && out.owned.includes(id)) out.equip[slot] = id;
  }
  return out;
}

const PetCos = {
  normalize: normalizePetCos,
  buy(p, id) {
    const item = PET_COSMETICS[id];
    if (!p || !item) return false;
    p.petCos = normalizePetCos(p.petCos);
    if (p.petCos.owned.includes(id) || Number(p.meso) < item.price) return false;
    p.meso -= item.price;
    p.petCos.owned.push(id);
    return true;
  },
  equip(p, id) {
    const item = PET_COSMETICS[id];
    if (!p || !item) return false;
    p.petCos = normalizePetCos(p.petCos);
    if (!p.petCos.owned.includes(id)) return false;
    if (p.petCos.equip[item.slot] === id) {
      p.petCos.equip[item.slot] = null;
      return 'unequip';
    }
    p.petCos.equip[item.slot] = id;
    return 'equip';
  },
  unequip(p, slotOrId) {
    if (!p) return false;
    p.petCos = normalizePetCos(p.petCos);
    const item = PET_COSMETICS[slotOrId];
    const slot = item ? item.slot : slotOrId;
    if (!PET_SLOTS.includes(slot) || !p.petCos.equip[slot]) return false;
    p.petCos.equip[slot] = null;
    return true;
  }
};

/* ============================================================
   3번 — 내 집 · 텃밭 · 트로피 (v12)
     · 씨앗/작물/가구/트로피 정의와 세이브 정규화
     · 성장은 실제 시간(Date.now) + 사냥 틱 보너스로 진행
   ============================================================ */
const HOME_PLOTS = 6;

/* 씨앗 — 덕팔 상점에서 산다. grow(초)는 물을 주지 않았을 때의 시간, watered 는 1.6배 빠르다. */
const SEEDS = {
  maple_strawberry: { id: 'maple_strawberry', name: '단풍 딸기 씨앗', crop: 'maple_strawberry', price: 60, grow: 150,
    range: [2, 3], color: '#ff6a7a', icon: 'seed_strawberry', desc: '약 2분 30초 · 단풍 딸기 2~3개' },
  golden_mushroom: { id: 'golden_mushroom', name: '황금 버섯 종균', crop: 'golden_mushroom', price: 120, grow: 280,
    range: [2, 3], color: '#ffc23a', icon: 'seed_goldmush', desc: '약 4분 40초 · 황금 버섯 2~3개' },
  starlight_herb: { id: 'starlight_herb', name: '별빛 허브 씨앗', crop: 'starlight_herb', price: 160, grow: 360,
    range: [2, 4], color: '#b6c8ff', icon: 'seed_starherb', desc: '약 6분 · 별빛 허브 2~4개' },
  rainbow_turnip: { id: 'rainbow_turnip', name: '무지개 순무 씨앗', crop: 'rainbow_turnip', price: 220, grow: 480,
    range: [1, 2], color: '#c58cff', icon: 'seed_turnip', desc: '약 8분 · 무지개 순무 1~2개' }
};
const SEED_IDS = Object.keys(SEEDS);

/* 가구 — 슬롯마다 하나씩 배치한다. 같은 슬롯의 다른 가구로 교체할 수 있다. */
const HOME_SLOTS = [
  { id: 'wall_left', name: '벽 왼쪽' },
  { id: 'wall_right', name: '벽 오른쪽' },
  { id: 'floor_left', name: '바닥 왼쪽' },
  { id: 'floor_right', name: '바닥 오른쪽' }
];
const FURNITURE = {
  fireplace: { id: 'fireplace', name: '벽난로', slot: 'wall_left', price: 1500, icon: '🔥', color: '#e08a4a',
    desc: '장작 타는 소리 · 집에 들어오면 HP가 조금씩 회복돼요' },
  bookshelf: { id: 'bookshelf', name: '책장', slot: 'wall_left', price: 1100, icon: '📚', color: '#b98a54',
    desc: '모험 기록이 차곡차곡 쌓인 책장' },
  starlight_lamp: { id: 'starlight_lamp', name: '별빛 스탠드', slot: 'wall_right', price: 900, icon: '🏮', color: '#ffe6a0',
    desc: '은은한 별빛을 내는 스탠드' },
  maple_frame: { id: 'maple_frame', name: '단풍 액자', slot: 'wall_right', price: 700, icon: '🖼', color: '#e85739',
    desc: '첫 모험의 가을을 담은 액자' },
  eundong_cushion: { id: 'eundong_cushion', name: '은동이 쿠션', slot: 'floor_left', price: 800, icon: '🛋', color: '#ffd9a0',
    desc: '은동이가 낮잠 자는 자리' },
  low_table: { id: 'low_table', name: '낮은 탁자', slot: 'floor_left', price: 1000, icon: '🪵', color: '#a8743e',
    desc: '따뜻한 차 한 잔을 올려 두는 탁자' },
  guitar_stand: { id: 'guitar_stand', name: '기타 스탠드', slot: 'floor_right', price: 1200, icon: '🎸', color: '#c98a4a',
    desc: '연주를 기다리는 기타' },
  maple_pot: { id: 'maple_pot', name: '단풍 화분', slot: 'floor_right', price: 750, icon: '🪴', color: '#5cc063',
    desc: '창가에 둔 어린 단풍나무' }
};
const FURNITURE_IDS = Object.keys(FURNITURE);

/* 보스 트로피 — 도감 처치 기록으로 해금된다. 전시하면 소소한 영구 보너스. */
const TROPHIES = [
  { id: 'kingslime', name: '킹슬라임의 왕관', boss: 'boss', color: '#8ef27a', bonus: { hp: 30 }, bonusText: '최대HP +30',
    line: '"버섯 숲의 왕좌가 이제 네 집 한켠에 있구나. 거북하지 않게 놓아 두렴."' },
  { id: 'arka', name: '아르카의 별빛', boss: 'boss2', color: '#cfe4ff', bonus: { atk: 5 }, bonusText: '공격력 +5',
    line: '"별은 누군가 올려다볼 때 비로소 빛난다더니, 여기서도 참 잘 빛나네."' },
  { id: 'luka', name: '루카의 뱃노래', boss: 'boss3', color: '#8fd8ff', bonus: { crit: 0.03 }, bonusText: '크리티컬 +3%p',
    line: '"뱃노래는 파도보다 집 벽에 어울리는구나. 조용해서 좋다."' },
  { id: 'cronos', name: '크로노스의 톱니', boss: 'boss4', color: '#ffe6a0', bonus: { atk: 3, exp: 0.06 }, bonusText: '공격력 +3 · 경험치 +6%',
    line: '"멈춘 시간도 벽난로 앞에서는 천천히 흘러가는 법이지."' }
];

/** v12 기본값 — v1~v11 세이브는 빈 집 · 빈 텃밭으로 병합된다 */
function normalizeHome(raw) {
  const out = { furn: {}, owned: [], garden: [], seen: [] };
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  if (Array.isArray(src.owned)) {
    for (const id of src.owned) if (FURNITURE[id] && !out.owned.includes(id)) out.owned.push(id);
  }
  const furn = src.furn && typeof src.furn === 'object' && !Array.isArray(src.furn) ? src.furn : {};
  for (const slot of HOME_SLOTS) {
    const id = furn[slot.id];
    if (id && FURNITURE[id] && FURNITURE[id].slot === slot.id && out.owned.includes(id)) out.furn[slot.id] = id;
  }
  const garden = Array.isArray(src.garden) ? src.garden : [];
  for (let i = 0; i < HOME_PLOTS; i++) {
    const plot = garden[i];
    if (!plot || typeof plot !== 'object' || !SEEDS[plot.seed]) { out.garden.push(null); continue; }
    const plantedAt = Number(plot.plantedAt);
    if (!isFinite(plantedAt) || plantedAt <= 0) { out.garden.push(null); continue; }
    out.garden.push({
      seed: plot.seed,
      plantedAt,
      watered: !!plot.watered,
      wateredAt: plot.watered && isFinite(Number(plot.wateredAt)) ? Number(plot.wateredAt) : 0,
      bonus: Math.max(0, Math.min(600, Number(plot.bonus) || 0))
    });
  }
  if (Array.isArray(src.seen)) {
    for (const id of src.seen) if (TROPHIES.some(t => t.id === id) && !out.seen.includes(id)) out.seen.push(id);
  }
  return out;
}

/* ============================================================
   4단계 — 확장 맵 현지 NPC (v13)
     · 별빛 고원 · 안개 해안 · 구름 길 · 시계탑의 현지 NPC 대화 진행
     · v1~v12 세이브는 빈 기록으로 병합된다
   ============================================================ */
const REGION_NPC_TYPES = ['starwatcher', 'lighthouse', 'postman', 'clockwright', 'danbi', 'hyeonbok', 'isol', 'sundeok',
  /* 3단계 — 잔향의 마을 */
  'tuner', 'echo_danbi', 'echo_isol', 'echo_hyeonbok'];
const ECHO_NPC_TYPES = { echo_danbi: 'danbi', echo_isol: 'isol', echo_hyeonbok: 'hyeonbok' };

function normalizeRegion(raw) {
  const out = { seen: {}, talk: {} };
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const seen = src.seen && typeof src.seen === 'object' && !Array.isArray(src.seen) ? src.seen : {};
  const talk = src.talk && typeof src.talk === 'object' && !Array.isArray(src.talk) ? src.talk : {};
  for (const type of REGION_NPC_TYPES) {
    if (seen[type]) out.seen[type] = true;
    const n = Math.floor(Number(talk[type]));
    if (n > 0) out.talk[type] = Math.min(9999, n);
  }
  return out;
}

const Home = {
  normalize: normalizeHome,
  owned(p, id) { return !!(p && p.home && p.home.owned.includes(id)); },
  placed(p, slot) { return p && p.home && p.home.furn ? (p.home.furn[slot] || null) : null; },
  /** 가구 구매 — 메소만 소모하고 소유 목록에 넣는다 (배치는 따로) */
  buy(p, id) {
    const item = FURNITURE[id];
    if (!p || !item) return false;
    p.home = normalizeHome(p.home);
    if (p.home.owned.includes(id) || Number(p.meso) < item.price) return false;
    p.meso -= item.price;
    p.home.owned.push(id);
    return true;
  },
  /** 배치 — 같은 슬롯의 기존 가구는 밀어낸다 */
  place(p, id) {
    const item = FURNITURE[id];
    if (!p || !item) return false;
    p.home = normalizeHome(p.home);
    if (!p.home.owned.includes(id)) return false;
    p.home.furn[item.slot] = id;
    return true;
  },
  remove(p, slot) {
    if (!p || !p.home || !p.home.furn[slot]) return false;
    delete p.home.furn[slot];
    return true;
  },
  /* ---------- 텃밭 ---------- */
  plot(p, i) { return (p && p.home && p.home.garden) ? p.home.garden[i] || null : null; },
  seedCount(p, id) { return (p && p.seeds && Number(p.seeds[id])) || 0; },
  /** 성장 경과(초) — 실제 시간 + 사냥 보너스, 물을 준 뒤에는 1.6배 */
  elapsed(plot, now) {
    if (!plot) return 0;
    const t = isFinite(Number(now)) ? Number(now) : Date.now();
    let sec = 0;
    if (plot.watered && plot.wateredAt > 0) {
      sec = (plot.wateredAt - plot.plantedAt) / 1000 + (t - plot.wateredAt) / 1000 * 1.6;
    } else {
      sec = (t - plot.plantedAt) / 1000;
    }
    return Math.max(0, sec + (Number(plot.bonus) || 0));
  },
  progress(plot, now) {
    if (!plot || !SEEDS[plot.seed]) return 0;
    return clamp(this.elapsed(plot, now) / SEEDS[plot.seed].grow, 0, 1);
  },
  ready(plot, now) { return !!plot && this.progress(plot, now) >= 1; },
  /** 씨앗 심기 — 빈 칸에만, 씨앗 1개를 소모한다 */
  plant(p, i, seedId, now) {
    if (!p || i < 0 || i >= HOME_PLOTS || !SEEDS[seedId]) return false;
    p.home = normalizeHome(p.home);
    if (p.home.garden[i]) return false;
    if (this.seedCount(p, seedId) <= 0) return false;
    p.seeds[seedId] -= 1;
    if (p.seeds[seedId] <= 0) delete p.seeds[seedId];
    p.home.garden[i] = { seed: seedId, plantedAt: isFinite(Number(now)) ? Number(now) : Date.now(), watered: false, wateredAt: 0, bonus: 0 };
    return true;
  },
  water(p, i) {
    const plot = this.plot(p, i);
    if (!plot || plot.watered || this.ready(plot)) return false;
    plot.watered = true;
    plot.wateredAt = Date.now();
    return true;
  },
  /** 수확 — 다 익은 칸만. 작물 재료를 돌려준다. */
  harvest(p, i, now) {
    const plot = this.plot(p, i);
    if (!plot || !this.ready(plot, now)) return null;
    const def = SEEDS[plot.seed];
    p.home.garden[i] = null;
    const n = randInt(def.range[0], def.range[1]);
    p.addMat(def.crop, n);
    return { crop: def.crop, n };
  },
  /** 사냥 틱 — 모든 성장 중인 칸에 조금씩 시간을 더한다 (지루하지 않게) */
  tickKills(p, n) {
    if (!p || !p.home) return 0;
    const add = 1.5 * Math.max(1, Number(n) || 1);
    let touched = 0;
    for (const plot of p.home.garden) {
      if (!plot) continue;
      plot.bonus = Math.min(600, (Number(plot.bonus) || 0) + add);
      touched++;
    }
    return touched;
  }
};

const Trophy = {
  list(p) {
    const codex = (p && p.codex && p.codex.bosses) || {};
    const story = (p && p.story) || {};
    const ownsCrown = !!(p && p.inv && p.inv.king_crown > 0);
    const cleared3 = Array.isArray(story.cleared) && story.cleared.indexOf(3) >= 0;
    return TROPHIES.map(t => ({
      ...t,
      unlocked: (Number(codex[t.boss]) || 0) > 0 || (t.id === 'kingslime' && (ownsCrown || cleared3))
    }));
  },
  unlocked(p, id) { return this.list(p).some(t => t.id === id && t.unlocked); },
  bonus(p) {
    const out = { hp: 0, atk: 0, crit: 0, exp: 0 };
    for (const t of this.list(p)) {
      if (!t.unlocked) continue;
      for (const k of Object.keys(out)) out[k] += Number(t.bonus[k]) || 0;
    }
    return out;
  },
  /** 아직 보지 않은 트로피의 첫 대사인가 */
  fresh(p, id) {
    return !!p && p.home && !p.home.seen.includes(id);
  }
};

/* 제작 목록 (요리 3 / 제작 장비 2 / 소모품 2) */
const RECIPES = [
  /* 1장 첫 요리 = 버섯 스튜 (사냥·채집 재료). 붕어구이는 2장 낚시를 배운 뒤 열린다. */
  { id: 'mushroom_stew', group: 'food', name: '버섯 스튜', desc: FOODS.mushroom_stew.desc,
    mats: { mush_cap: 2, herb: 1, maple_berry: 1 }, out: { food: 'mushroom_stew', n: 1 }, icon: 'dish_stew' },
  { id: 'grilled_carp', group: 'food', name: '붕어구이', desc: FOODS.grilled_carp.desc,
    mats: { carp: 2, herb: 1 }, out: { food: 'grilled_carp', n: 1 }, icon: 'dish_fish', unlock: 'ch2' },
  { id: 'golden_carp_sashimi', group: 'food', name: '황금 잉어 회', desc: FOODS.golden_carp_sashimi.desc,
    mats: { golden_carp: 1, pearl: 1 }, out: { food: 'golden_carp_sashimi', n: 1 }, icon: 'dish_sashimi' },
  /* 3번 — 텃밭 작물 · 희귀 어종 요리 */
  { id: 'maple_strawberry_pie', group: 'food', name: '단풍 딸기 파이', desc: FOODS.maple_strawberry_pie.desc,
    mats: { maple_strawberry: 3, herb: 2 }, out: { food: 'maple_strawberry_pie', n: 1 }, icon: 'dish_pie' },
  { id: 'mushroom_cream_soup', group: 'food', name: '버섯 크림 수프', desc: FOODS.mushroom_cream_soup.desc,
    mats: { golden_mushroom: 2, mush_cap: 2 }, out: { food: 'mushroom_cream_soup', n: 1 }, icon: 'dish_cream' },
  { id: 'starlight_herb_tea', group: 'food', name: '별빛 허브차', desc: FOODS.starlight_herb_tea.desc,
    mats: { starlight_herb: 2, herb: 1 }, out: { food: 'starlight_herb_tea', n: 1 }, icon: 'dish_tea' },
  { id: 'moon_eel_grill', group: 'food', name: '달빛 장어 구이', desc: FOODS.moon_eel_grill.desc,
    mats: { moon_eel: 1, mist_ray: 1, herb: 2 }, out: { food: 'moon_eel_grill', n: 1 }, icon: 'dish_eel' },
  { id: 'rainbow_turnip_salad', group: 'food', name: '무지개 순무 샐러드', desc: FOODS.rainbow_turnip_salad.desc,
    mats: { rainbow_turnip: 1, ember_koi: 1, maple_strawberry: 2 }, out: { food: 'rainbow_turnip_salad', n: 1 }, icon: 'dish_salad' },
  { id: 'pearl_sword', group: 'equip', name: '진주 단풍검', desc: '무기 · 공격력 +22, 최대HP +10 (제작 전용)',
    mats: { pearl: 2, golden_carp: 2, maple_berry: 3 }, out: { item: 'pearl_sword' }, icon: 'sword_pearl' },
  { id: 'guardian_hat', group: 'equip', name: '단풍 수호자 모자', desc: '모자 · 공격력 +4, 최대HP +55 (제작 전용)',
    mats: { pearl: 1, rainbow_trout: 2, herb: 5 }, out: { item: 'guardian_hat' }, icon: 'hat_guardian' },
  { id: 'ring_pearl', group: 'equip', name: '진주 반지', desc: '반지 · 치명타 +6%, 치명타 피해 +20%, 처치 시 MP +6 (제작 전용)',
    mats: { pearl: 2, star_shard: 2, maple_berry: 4 }, out: { item: 'ring_pearl' }, icon: 'ring_pearl' },
  { id: 'cape_tide', group: 'equip', name: '조류의 망토', desc: '망토 · 스킬 쿨타임 -10%, 처치 시 MP +8 (제작 전용)',
    mats: { sea_glass: 4, fog_shell: 3, ghost_coin: 2 }, out: { item: 'cape_tide' }, icon: 'cape_tide' },
  { id: 'red_potion', group: 'consumable', name: '빨간 포션 ×3', desc: 'HP 포션 3개',
    mats: { herb: 2, slime_gel: 1 }, out: { potion: 'hp', n: 3 }, icon: 'potion_hp' },
  { id: 'blue_potion', group: 'consumable', name: '파란 포션 ×3', desc: 'MP 포션 3개',
    mats: { maple_berry: 2, ribbon: 1 }, out: { potion: 'mp', n: 3 }, icon: 'potion_mp' }
];

/* 덕팔 상점 판매가. 장비 가격은 희귀도와 강화 단계로 계산한다. */
const EQUIP_SELL = { 0: 80, 1: 260, 2: 700 };
const MAT_SELL = {
  herb: 5, maple_berry: 6, slime_gel: 4, mush_cap: 6, ribbon: 7,
  carp: 8, rainbow_trout: 14, golden_carp: 40, pearl: 60, star_shard: 45,
  fog_shell: 12, ghost_coin: 15, sea_glass: 10, drift_score: 80,
  /* 3번 — 텃밭 작물 · 희귀 어종 */
  maple_strawberry: 18, golden_mushroom: 34, starlight_herb: 48, rainbow_turnip: 70,
  ember_koi: 55, mist_ray: 60, moon_eel: 95
};
const FOOD_SELL = {
  grilled_carp: 40, mushroom_stew: 50, golden_carp_sashimi: 140,
  maple_strawberry_pie: 120, mushroom_cream_soup: 130, starlight_herb_tea: 140,
  moon_eel_grill: 190, rainbow_turnip_salad: 210
};
/* '전리품 일괄'이 건드리는 몬스터 전리품 — 강화·제작 재료와 채집/낚시 재료는 개별 판매로만 */
const LOOT_MATS = ['slime_gel', 'mush_cap', 'ribbon', 'fog_shell', 'ghost_coin'];

const Market = {
  equipPrice(p, id) {
    const item = ITEMS[id];
    if (!item) return 0;
    return (EQUIP_SELL[item.rare] || 0) + Math.max(0, Number(p && p.enh && p.enh[id]) || 0) * 40;
  },
  equipSellable(p, id) {
    const item = ITEMS[id];
    if (!p || !item) return 0;
    const total = Math.max(0, Math.floor(Number(p.inv && p.inv[id]) || 0));
    const equipped = !!(p.equip && p.equip[item.slot] === id);
    return Math.max(0, total - (equipped ? 1 : 0));
  },
  reservedMat(p, id) {
    if (!p || !id) return 0;
    const state = p.quests && typeof p.quests === 'object' ? p.quests : { active: [] };
    const active = Array.isArray(state.active) ? state.active : [];
    const reserved = {};
    const reserveRecipe = (recipe, times) => {
      if (!recipe || !recipe.mats || times <= 0) return;
      for (const matId of Object.keys(recipe.mats)) reserved[matId] = (reserved[matId] || 0) + recipe.mats[matId] * times;
    };
    for (const entry of active) {
      const quest = typeof QUESTS !== 'undefined' && QUESTS.find(q => q.id === entry.id);
      if (!quest) continue;
      const index = Math.max(0, Math.min(quest.steps.length - 1, Math.floor(Number(entry.index) || 0)));
      const step = quest.steps[index];
      if (!step) continue;
      const left = Math.max(0, step.need - (Math.floor(Number(entry.progress) || 0)));
      if (step.kind === 'gather' && left > 0) reserved[step.target] = (reserved[step.target] || 0) + left;
      if (step.kind === 'craft' && left > 0) {
        let recipe = typeof RECIPES !== 'undefined' && RECIPES.find(r => r.id === step.target);
        if (step.target === 'any' && typeof RECIPES !== 'undefined') {
          const available = (candidate) => Object.keys(candidate.mats || {}).every(matId =>
            (Number(p.mats && p.mats[matId]) || 0) - (reserved[matId] || 0) >= candidate.mats[matId] * left);
          recipe = RECIPES.find(available) || RECIPES[0];
        }
        reserveRecipe(recipe, left);
      }
    }
    return reserved[id] || 0;
  },
  matSellable(p, id) {
    return p && MATERIALS[id]
      ? Math.max(0, Math.floor(Number(p.mats && p.mats[id]) || 0) - this.reservedMat(p, id)) : 0;
  },
  foodSellable(p, id) {
    return p && FOODS[id] ? Math.max(0, Math.floor(Number(p.foods && p.foods[id]) || 0)) : 0;
  },
  sellEquip(p, id, n) {
    const available = this.equipSellable(p, id);
    const count = n === undefined || n === Infinity ? available : Math.min(available, Math.max(0, Math.floor(Number(n) || 0)));
    if (!count) return 0;
    const unitPrice = this.equipPrice(p, id);
    p.inv[id] -= count;
    if (p.inv[id] <= 0) {
      delete p.inv[id];
      if (p.enh) delete p.enh[id];
    }
    const earned = count * unitPrice;
    p.meso = (Number(p.meso) || 0) + earned;
    return earned;
  },
  sellMat(p, id, n) {
    if (!p || !MAT_SELL[id]) return 0;
    const available = this.matSellable(p, id);
    const count = n === undefined || n === Infinity ? available : Math.min(available, Math.max(0, Math.floor(Number(n) || 0)));
    if (!count) return 0;
    p.mats[id] -= count;
    if (p.mats[id] <= 0) delete p.mats[id];
    const earned = count * MAT_SELL[id];
    p.meso = (Number(p.meso) || 0) + earned;
    return earned;
  },
  sellFood(p, id, n) {
    if (!p || !FOOD_SELL[id]) return 0;
    const available = this.foodSellable(p, id);
    const count = n === undefined || n === Infinity ? available : Math.min(available, Math.max(0, Math.floor(Number(n) || 0)));
    if (!count) return 0;
    p.foods[id] -= count;
    if (p.foods[id] <= 0) delete p.foods[id];
    const earned = count * FOOD_SELL[id];
    p.meso = (Number(p.meso) || 0) + earned;
    return earned;
  },
  /* '중복 장비 일괄' — 같은 장비를 1개씩은 남기고 여분만 판매한다 */
  bulkEquip(p) {
    let total = 0;
    if (!p || !p.inv) return total;
    for (const id of Object.keys(p.inv)) {
      if (!ITEMS[id]) continue;
      const spare = Math.max(0, this.equipSellable(p, id) - (p.equip && p.equip[ITEMS[id].slot] === id ? 0 : 1));
      if (spare > 0) total += this.sellEquip(p, id, spare);
    }
    return total;
  },
  /* '전리품 일괄' — 몬스터 전리품만. 의뢰 보호 수량은 남긴다. */
  bulkLoot(p) {
    let total = 0;
    if (!p) return total;
    for (const id of LOOT_MATS) total += this.sellMat(p, id, Infinity);
    return total;
  }
};

const RECIPE_GROUPS = [
  { id: 'food', label: '전투 버프 요리' },
  { id: 'equip', label: '제작 전용 장비' },
  { id: 'consumable', label: '소모품' }
];

/* ============================================================
   5단계 — 1차 전직 (Lv.5)
     R / T 두 키에 직업 스킬을 연결한다.
   ============================================================ */
const JOB_LEVEL = 5;

const JOBS = {
  warrior: {
    id: 'warrior', name: '전사', tag: '근접 · 강타', color: '#ff8a5a',
    icon: 'job_warrior',
    desc: '두 손에 검을 쥐고 정면에서 맞서는 전사예요. 단단한 몸과 묵직한 한 방이 무기죠.',
    bonus: { hp: 60, atk: 5 },
    bonusText: '최대HP +60 · 공격력 +5',
    skills: [
      { id: 'charge', name: '돌진', key: 'R', mp: 12, cd: 5.5, color: '#ff9a5a',
        inflict: { kind: 'stun', dur: 1.2 },
        desc: '앞으로 돌진하면서 지나치는 적을 베어 넘겨요 (관통). 스친 적은 1.2초 기절해요.' },
      { id: 'whirl', name: '회전베기', key: 'T', mp: 20, cd: 8.5, color: '#ffcf6a',
        inflict: { kind: 'stun', dur: 1.2 },
        desc: '360도로 돌며 강하게 내리쳐 주변 적을 전부 쓸어버려요. 맞은 적은 1.2초 기절해요.' }
    ]
  },
  archer: {
    id: 'archer', name: '궁수', tag: '원거리 · 연사', color: '#7fe0a0',
    icon: 'job_archer',
    desc: '멀리서 화살을 꽂는 궁수예요. 빠른 연사와 궤도를 뚫는 한 발로 싸우죠.',
    bonus: { atk: 4, crit: 0.06 },
    bonusText: '공격력 +4 · 크리티컬 +6%p',
    skills: [
      { id: 'rapid', name: '속사', key: 'R', mp: 14, cd: 4.5, color: '#9ef0b8',
        inflict: { kind: 'slow', dur: 2.5 },
        desc: '앞으로 화살 5발을 연달아 쏴요. 맞은 적은 2.5초 느려져요.' },
      { id: 'pierce', name: '관통 화살', key: 'T', mp: 20, cd: 7.5, color: '#ffe06a',
        inflict: { kind: 'bleed', dur: 3.0 },
        desc: '긴 화살 한 발로 앞쪽 적들을 꿰뚫어요. 꿰뚫린 적은 출혈로 계속 피를 흘려요.' }
    ]
  },
  mage: {
    id: 'mage', name: '마법사', tag: '공간 · 원소', color: '#c8a8ff',
    icon: 'job_mage',
    desc: '공간을 접고 원소를 부리는 마법사예요. 순식간에 자리를 비우고 별빛을 떨어뜨리죠.',
    bonus: { mp: 45, atk: 3 },
    bonusText: '최대MP +45 · 공격력 +3',
    skills: [
      { id: 'teleport', name: '텔레포트', key: 'R', mp: 10, cd: 3.6, color: '#bff2ff',
        desc: '바라보는 방향으로 순간이동해서 위기를 벗어나요.' },
      { id: 'elemental', name: '원소 마법', key: 'T', mp: 24, cd: 6.5, color: '#c8a8ff',
        inflict: { kind: 'burn', dur: 3.0 },
        desc: '앞쪽에 원소 폭발을 일으켜 범위 피해를 줘요. 휩쓸린 적은 화상으로 타올라요.' }
    ]
  }
};

const JOB_IDS = ['warrior', 'archer', 'mage'];

/* ============================================================
   3-1단계 — 2차 전직 (Lv.15)
     1차 직업을 이어받아 이름·패시브·전용 스킬(Y)을 얻는다.
   ============================================================ */
const JOB2_LEVEL = 15;

const JOBS2 = {
  knight: {
    id: 'knight', base: 'warrior', name: '나이트', tag: '성기사 · 수호', color: '#ffd06a',
    icon: 'job2_knight',
    desc: '검에 성스러운 빛을 두르는 기사예요. 맞으면서 버티고, 내리치는 한 방으로 전장을 정리하죠.',
    passive: { hp: 120, atk: 8, def: 0.12 },
    passiveText: '최대HP +120 · 공격력 +8 · 받는 피해 -12%',
    skill: {
      id: 'judgment', name: '심판의 일격', key: 'Y', mp: 30, cd: 11, color: '#ffe6a0',
      inflict: { kind: 'stun', dur: 1.2 },
      desc: '성스러운 빛의 검을 내리쳐 앞쪽을 정화해요. 적중하면 HP를 회복하고, 맞은 적은 1.2초 기절해요.'
    }
  },
  ranger: {
    id: 'ranger', base: 'archer', name: '레인저', tag: '사냥 · 폭풍', color: '#8cf0b8',
    icon: 'job2_ranger',
    desc: '바람을 읽고 화살을 쏟아 내는 사냥꾼이에요. 발이 빠르고 치명타가 연달아 터지죠.',
    passive: { atk: 6, crit: 0.12, move: 0.12 },
    passiveText: '공격력 +6 · 치명타 +12%p · 이동속도 +12%',
    skill: {
      id: 'arrow_rain', name: '애로우 레인', key: 'Y', mp: 28, cd: 10, color: '#bfffe0',
      inflict: { kind: 'bleed', dur: 2.5 },
      desc: '앞쪽 하늘에서 화살비를 쏟아 넓은 범위를 덮어요. 맞은 적은 출혈로 피를 흘려요.'
    }
  },
  wizard: {
    id: 'wizard', base: 'mage', name: '위자드', tag: '별빛 · 유성', color: '#c8a8ff',
    icon: 'job2_wizard',
    desc: '별자리를 손끝에 끌어내리는 마법사예요. 마력이 빨리 돌아오고 유성이 하늘에서 떨어지죠.',
    passive: { atk: 10, mpRegen: 1.3, cdr: 0.2 },
    passiveText: '공격력 +10 · MP 회복 +1.3/초 · 스킬 쿨타임 -20%',
    skill: {
      id: 'meteor', name: '별빛 유성', key: 'Y', mp: 34, cd: 12, color: '#d8c4ff',
      inflict: { kind: 'burn', dur: 3.5 },
      desc: '별빛 유성을 떨어뜨려 착지점에 큰 폭발을 일으켜요. 휩쓸린 적은 화상으로 타요.'
    }
  }
};

const JOB2_IDS = ['knight', 'ranger', 'wizard'];
/** 1차 직업 id → 2차 전직 id */
function job2For(jobId) {
  const found = JOB2_IDS.find(id => JOBS2[id].base === jobId);
  return found || null;
}

/* ============================================================
   3차 — 3차 전직 (Lv.25)
     2차 직업을 이어받아 패시브와 고유 궁극기(U)를 얻는다.
   ============================================================ */
const JOB3_LEVEL = 25;

const JOBS3 = {
  paladin: {
    id: 'paladin', base: 'knight', root: 'warrior', name: '팔라딘', tag: '성역 · 심판', color: '#ffe6a0',
    icon: 'job3_paladin',
    desc: '빛으로 땅을 봉헌하는 성기사예요. 쓰러질수록 더 단단해지고, 하늘의 심판을 내려 전장을 정리하죠.',
    passive: { hp: 200, atk: 12, def: 0.10 },
    passiveText: '최대HP +200 · 공격력 +12 · 받는 피해 -10%',
    ultimate: {
      id: 'sanctuary', name: '천상의 심판', key: 'U', mp: 55, cd: 26, color: '#fff2c0',
      inflict: { kind: 'defdown', dur: 6.0 },
      desc: '하늘에서 빛의 기둥을 내려 주변을 정화해요. 큰 피해를 주면서 HP도 회복하고, 잠깐 무적이 돼요. 맞은 적은 방어가 무너지고요.'
    }
  },
  bowmaster: {
    id: 'bowmaster', base: 'ranger', root: 'archer', name: '보우마스터', tag: '폭풍 · 연사', color: '#bfffe0',
    icon: 'job3_bowmaster',
    desc: '바람의 궤적을 그대로 쏘는 활의 대가예요. 한 번 숨을 들이쉬면 폭풍 같은 화살이 쏟아지죠.',
    passive: { atk: 10, crit: 0.12, move: 0.08 },
    passiveText: '공격력 +10 · 치명타 +12%p · 이동속도 +8%',
    ultimate: {
      id: 'tempest', name: '폭풍의 화살', key: 'U', mp: 52, cd: 24, color: '#d8ffe8',
      inflict: { kind: 'slow', dur: 2.5 },
      desc: '앞으로 화살 18발을 폭풍처럼 쏟아 내요. 화살마다 바람이 엇갈려 궤적이 퍼지고, 맞은 적은 느려져요.'
    }
  },
  archmage: {
    id: 'archmage', base: 'wizard', root: 'mage', name: '아크메이지', tag: '성좌 · 창세', color: '#dcc8ff',
    icon: 'job3_archmage',
    desc: '별자리를 통째로 끌어내리는 대마법사예요. 마력이 끊이지 않고, 하늘에서 성좌가 떨어지죠.',
    passive: { atk: 14, mpRegen: 1.2, cdr: 0.12 },
    passiveText: '공격력 +14 · MP 회복 +1.2/초 · 스킬 쿨타임 -12%',
    ultimate: {
      id: 'starlight', name: '성좌 강림', key: 'U', mp: 60, cd: 28, color: '#e0d0ff',
      inflict: { kind: 'freeze', dur: 2.2 },
      desc: '앞쪽에 별 다섯 개를 떨어뜨려 넓은 범위를 연달아 터뜨려요. 휩쓸린 적은 얼어붙어요.'
    }
  }
};

const JOB3_IDS = ['paladin', 'bowmaster', 'archmage'];
/** 2차 직업 id → 3차 전직 id */
function job3For(job2Id) {
  const found = JOB3_IDS.find(id => JOBS3[id].base === job2Id);
  return found || null;
}
/** 상점에서 파는 장신구 */
const SHOP_ACCESSORIES = ['ring_maple', 'cape_traveler'];

/* ============================================================
   5단계 — 장비 강화 (+1 ~ +7)
     · 실패해도 장비가 파괴되거나 등급이 내려가지 않는 안전한 도전
     · 실패 시 메소 절반 환급 + 재료 소모
   ============================================================ */
const ENH_MAX = 7;

const ENHANCE = {
  /* steps[현재 강화도] = 다음 단계 도전 비용과 확률 */
  steps: [
    { meso: 80, mats: { slime_gel: 1 }, rate: 0.95 },
    { meso: 160, mats: { slime_gel: 2 }, rate: 0.88 },
    { meso: 280, mats: { mush_cap: 2 }, rate: 0.8 },
    { meso: 460, mats: { pearl: 1 }, rate: 0.7 },
    { meso: 700, mats: { pearl: 1, star_shard: 1 }, rate: 0.58 },
    { meso: 1000, mats: { pearl: 2, star_shard: 2 }, rate: 0.45 },
    { meso: 1500, mats: { pearl: 3, star_shard: 3 }, rate: 0.32 }
  ],
  /** 강화 단계별 추가 능력치 — 무기는 단계당 +3 (내실 성장의 본체) */
  bonus(id, lv) {
    const it = ITEMS[id];
    if (!it || !lv) return { atk: 0, hp: 0 };
    if (it.slot === 'weapon') return { atk: lv * 3, hp: lv * 3 };
    return { atk: Math.ceil(lv * 0.5), hp: lv * 7 };
  },
  /** 표시용 접두어: +3 */
  label(id, lv) { return (lv > 0 ? '+' + lv + ' ' : '') + (ITEMS[id] ? ITEMS[id].name : ''); }
};

/* ============================================================
   5단계 — 수집 도감
     처치한 몬스터 · 낚은 물고기 · 획득 전리품 · 처치 보스
   ============================================================ */
const DEX = {
  monsters: {
    label: '몬스터', color: '#8ef27a',
    entries: {
      slime: { name: '초록 슬라임', desc: '초록버섯의 언덕에서 폴짝거리는 슬라임. 겁이 많아요.' },
      mushroom: { name: '주황버섯', desc: '갓을 흔들며 걷는 버섯. 한 번 놀라면 멀리 뛰어요.' },
      pig: { name: '리본돼지', desc: '빨간 리본을 단 돼지. 달리기만큼은 누구에게도 안 져요.' },
      star_sprite: { name: '별빛 정령', desc: '별빛 단풍 고원을 떠도는 작은 정령. 손끝에서 별을 쏴요.' },
      crystal_golem: { name: '수정 골렘', desc: '고원 깊은 곳의 수정이 굳어 깨어난 골렘. 느리지만 단단해요.' },
      mist_crab: { name: '안개 소라게', desc: '젖은 조가비를 등에 지고 해안을 걸어요. 발자국에 작은 물결이 남고요.' },
      wraith_sailor: { name: '망령 선원', desc: '난파선의 기억을 되풀이하는 선원. 유령 불꽃과 돌진을 써요.' },
      cloud_spirit: { name: '구름 정령', desc: '구름 위 단풍 길을 떠도는 솜사탕 같은 정령. 작은 별을 굴려 쏴요.' },
      sky_knight: { name: '하늘 기사', desc: '구름 길을 지키는 작은 기사. 창을 세우고 곧게 돌진해요.' },
      clock_doll: { name: '태엽 인형', desc: '잊혀진 시계탑을 걷는 태엽 인형. 등에 단 열쇠가 아직 돌아가요.' },
      clock_guard: { name: '시계탑 수호병', desc: '황동과 강철로 빚은 자동 기사. 느리지만 한 번 휘두르면 무거워요.' }
    }
  },
  fish: {
    label: '낚시', color: '#8fd8ff',
    entries: {
      carp: { name: '붕어', desc: '단풍 연못에서 가장 흔한 물고기.' },
      rainbow_trout: { name: '무지개 송어', desc: '비늘에 무지개빛이 도는 송어. 손맛이 좋아요.' },
      golden_carp: { name: '황금 잉어', desc: '연못의 전설이에요. PERFECT 판정에서 자주 올라요.' },
      pearl: { name: '빛나는 진주', desc: '물속에서 빛나는 진주. 강화 재료로 귀해요.' },
      ember_koi: { name: '노을 잉어', desc: '해 질 무렵(18:00~06:00) 단풍 연못에서만 오르는 잉어.' },
      mist_ray: { name: '안개 가오리', desc: '안개 단풍 해안의 물안개 속을 미끄러지는 가오리.' },
      moon_eel: { name: '달빛 장어', desc: '밤(20:00~04:00)에만 안개 해안에서 잡히는 은빛 장어.' }
    }
  },
  loot: {
    label: '전리품', color: '#ffb45a',
    entries: {
      herb: { name: '약초', desc: '들판에서 캐는 향긋한 약초예요.' },
      maple_berry: { name: '단풍 열매', desc: '단풍나무에 맺힌 새콤한 열매예요.' },
      slime_gel: { name: '슬라임 방울', desc: '초록 슬라임이 떨어뜨린 말랑한 방울이에요.' },
      mush_cap: { name: '주황버섯 갓', desc: '주황버섯의 쫄깃한 갓. 요리에 써요.' },
      ribbon: { name: '리본 조각', desc: '리본돼지의 빨간 리본 조각.' },
      star_shard: { name: '별빛 조각', desc: '별빛 고원에 떨어진 별의 파편. 높은 강화에 써요.' },
      fog_shell: { name: '안개 조가비', desc: '바닷가 안개가 내려앉은 조가비.' },
      ghost_coin: { name: '유령 동전', desc: '난파선의 선원이 남긴 낡은 동전.' },
      sea_glass: { name: '바다 유리', desc: '파도가 오래 다듬은 푸른 유리.' },
      drift_score: { name: '표류 악보', desc: '조류의 뱃노래가 적힌 젖은 악보.' },
      cloud_veil: { name: '구름 베일', desc: '구름 정령이 흘리는 가벼운 천 조각.' },
      gear_cog: { name: '태엽 톱니', desc: '시계탑의 인형과 수호병에게서 떨어진 톱니바퀴.' },
      time_shard: { name: '시간의 파편', desc: '멈춘 순간이 굳어 생긴 파편. 초침이 느리게 움직인다.' },
      maple_strawberry: { name: '단풍 딸기', desc: '텃밭에서 붉게 익은 딸기. 파이로 구우면 달아요.' },
      golden_mushroom: { name: '황금 버섯', desc: '텃밭에서 노랗게 피어난 버섯. 크림 수프에 잘 어울려요.' },
      starlight_herb: { name: '별빛 허브', desc: '밤에 은은히 빛나는 허브. 차로 우려내요.' },
      rainbow_turnip: { name: '무지개 순무', desc: '결이 무지갯빛으로 도는 순무. 샐러드로 먹어요.' }
    }
  },
  bosses: {
    label: '보스', color: '#ff8a6a',
    entries: {
      boss: { name: '킹슬라임', desc: '버섯 숲 깊은 곳의 지배자. 지진 파동과 쿵 찍기를 써요.' },
      boss2: { name: '별빛 수호자 아르카', desc: '별이 잠든 제단을 지키는 수호자. 별빛 탄막과 장판으로 길을 막아요.' },
      boss3: { name: '유령 선장 루카', desc: '난파된 해적선의 선장. 닻과 뱃노래로 오래된 안개를 지켜요.' },
      boss4: { name: '시간의 수호자 크로노스', desc: '성소 제단을 지키는 시간의 수호자. 진자와 톱니, 멈춘 순간으로 길을 막아요.' },
      boss_water: { name: '수문지기 골잠이', desc: '잔뿌리골 본수로를 지키는 거대한 두꺼비. 수문을 눌러 물을 독차지해요.' },
      boss_whale: { name: '안개고래 등불등', desc: '안개 해안을 도는 고래. 등을 밝혀 배를 집으로 데려간다고 믿어요.' },
      boss_mail: { name: '봉투지기 호롱', desc: '바람우편정거장의 봉투 수호자. 밀린 우편을 발신인에게 돌려보내려 해요.' }
    }
  }
};

const DEX_CATS = ['monsters', 'fish', 'loot', 'bosses'];

/* 도감 달성 보상 — 영구 보너스 (v14: 내실 성장의 한 축으로 보강) */
const DEX_REWARDS = [
  { id: 'mon3', cat: 'monsters', need: 3, name: '몬스터 도감 3종', desc: '공격력 +3', bonus: { atk: 3 } },
  { id: 'monAll', cat: 'monsters', need: 5, name: '몬스터 도감 완성', desc: '공격력 +6', bonus: { atk: 6 } },
  { id: 'fishAll', cat: 'fish', need: 4, name: '낚시 도감 완성', desc: '최대HP +30', bonus: { hp: 30 } },
  { id: 'lootAll', cat: 'loot', need: 6, name: '전리품 도감 완성', desc: '크리티컬 +5%p', bonus: { crit: 0.05 } },
  { id: 'bossAll', cat: 'bosses', need: 2, name: '보스 도감 완성', desc: '최대HP +40 · 공격력 +5', bonus: { hp: 40, atk: 5 } }
];

function defaultDex() {
  return { monsters: {}, fish: {}, loot: {}, bosses: {} };
}

function normalizeDex(raw) {
  const out = defaultDex();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const cat of DEX_CATS) {
    const src = raw[cat];
    if (!src || typeof src !== 'object' || Array.isArray(src)) continue;
    for (const id of Object.keys(src)) {
      if (!DEX[cat].entries[id]) continue;
      const n = Math.floor(Number(src[id]));
      if (n > 0) out[cat][id] = Math.min(999999, n);
    }
  }
  return out;
}

/* 낚시 어획표 (가중치) — 맵과 시간대에 따라 희귀 어종이 섞인다 */
const FISH_TABLE = [
  { id: 'carp', w: 50 },
  { id: 'rainbow_trout', w: 27 },
  { id: 'golden_carp', w: 14 },
  { id: 'pearl', w: 9 }
];
const FISH_LISTS = {
  default: FISH_TABLE,
  town: [
    { id: 'carp', w: 46 },
    { id: 'rainbow_trout', w: 25 },
    { id: 'golden_carp', w: 13 },
    { id: 'pearl', w: 8 },
    { id: 'ember_koi', w: 8, hours: [18, 6] }
  ],
  coast: [
    { id: 'carp', w: 22 },
    { id: 'rainbow_trout', w: 20 },
    { id: 'golden_carp', w: 8 },
    { id: 'pearl', w: 7 },
    { id: 'mist_ray', w: 22 },
    { id: 'moon_eel', w: 11, hours: [20, 4] }
  ]
};
/** 지금 시간대에 오르는 어종만 — hours 는 [시작, 끝) 이고 자정을 넘으면 반대 */
function fishTableFor(mapId, hour) {
  const list = FISH_LISTS[mapId] || FISH_LISTS.default;
  const h = isFinite(Number(hour)) ? Math.floor(Number(hour)) : new Date().getHours();
  return list.filter(f => {
    if (!f.hours) return true;
    const a = f.hours[0], b = f.hours[1];
    return a <= b ? (h >= a && h < b) : (h >= a || h < b);
  });
}

function rollFish(perfect, opts) {
  const o = opts || {};
  const list = fishTableFor(o.mapId || 'default', o.hour);
  const rare = id => id === 'golden_carp' || id === 'pearl' || id === 'ember_koi' || id === 'mist_ray' || id === 'moon_eel';
  let total = 0;
  const ws = list.map(f => {
    const w = (perfect && rare(f.id)) ? f.w * 2.4 : f.w;
    total += w;
    return w;
  });
  let r = Math.random() * total;
  for (let i = 0; i < list.length; i++) {
    r -= ws[i];
    if (r <= 0) return list[i].id;
  }
  return list[0].id;
}

/* 몬스터 전리품: [재료 id, 확률, 최소, 최대] */
const MONSTER_LOOT = {
  slime: [['slime_gel', 0.55, 1, 2], ['herb', 0.12, 1, 1]],
  mushroom: [['mush_cap', 0.55, 1, 2], ['herb', 0.12, 1, 1]],
  pig: [['ribbon', 0.5, 1, 2], ['maple_berry', 0.16, 1, 1]],
  star_sprite: [['star_shard', 0.55, 1, 2], ['maple_berry', 0.2, 1, 1]],
  crystal_golem: [['star_shard', 0.8, 1, 2], ['pearl', 0.16, 1, 1]],
  mist_crab: [['fog_shell', 0.82, 1, 2], ['sea_glass', 0.24, 1, 1]],
  wraith_sailor: [['ghost_coin', 0.78, 1, 2], ['drift_score', 0.12, 1, 1]],
  cloud_spirit: [['cloud_veil', 0.8, 1, 2], ['star_shard', 0.2, 1, 1]],
  sky_knight: [['star_shard', 0.7, 1, 2], ['cloud_veil', 0.22, 1, 1]],
  clock_doll: [['gear_cog', 0.85, 1, 2], ['pearl', 0.14, 1, 1]],
  clock_guard: [['gear_cog', 0.9, 2, 3], ['time_shard', 0.16, 1, 1]],
  boss: [['pearl', 1, 1, 1], ['slime_gel', 1, 2, 3]],
  boss2: [['star_shard', 1, 3, 4], ['pearl', 1, 2, 2], ['golden_carp', 0.5, 1, 1]],
  boss3: [['ghost_coin', 1, 3, 5], ['fog_shell', 1, 2, 3], ['sea_glass', 0.8, 1, 2]],
  boss4: [['time_shard', 1, 4, 6], ['gear_cog', 1, 3, 5], ['cloud_veil', 1, 2, 3]],
  boss_water: [['reed_fiber', 1, 3, 5], ['herb', 1, 2, 3], ['pearl', 0.5, 1, 1]],
  boss_whale: [['tide_glass', 1, 3, 5], ['sea_glass', 1, 2, 3], ['fog_shell', 0.8, 1, 2]],
  boss_mail: [['envelope_paper', 1, 3, 5], ['cloud_veil', 1, 2, 3], ['gear_cog', 0.6, 1, 2]]
};

function rollLoot(type, mult) {
  const table = MONSTER_LOOT[type];
  const m = isFinite(Number(mult)) && Number(mult) > 0 ? Number(mult) : 1;
  if (!table) return [];
  const out = [];
  for (const [id, chance, lo, hi] of table) {
    if (Math.random() < Math.min(1, chance * m)) out.push({ id, n: randInt(lo, hi) });
  }
  return out;
}

/* 몬스터별 장비 드롭표: { chance, items: [[itemId, weight], ...] } */
const EQUIP_DROPS = {
  slime: { chance: 0.1, items: [['wood_sword', 5], ['maple_hat', 5]] },
  mushroom: { chance: 0.11, items: [['maple_hat', 4], ['mush_hat', 3], ['wood_sword', 3]] },
  pig: { chance: 0.12, items: [['steel_sword', 3], ['mush_hat', 3], ['maple_hat', 2]] },
  star_sprite: { chance: 0.12, items: [['steel_sword', 3], ['pearl_sword', 2], ['mush_hat', 2]] },
  crystal_golem: { chance: 0.16, items: [['flame_sword', 2], ['guardian_hat', 3], ['steel_sword', 2]] },
  mist_crab: { chance: 0.06, items: [['tide_sword', 1]] },
  wraith_sailor: { chance: 0.08, items: [['tide_sword', 1]] },
  cloud_spirit: { chance: 0.09, items: [['ring_star', 2], ['cape_tide', 1], ['starlight_sword', 1]] },
  sky_knight: { chance: 0.11, items: [['starlight_sword', 2], ['ring_star', 2], ['star_crown', 1]] },
  clock_doll: { chance: 0.11, items: [['ring_star', 2], ['cape_tide', 2], ['star_crown', 1]] },
  clock_guard: { chance: 0.15, items: [['starlight_sword', 2], ['star_crown', 2], ['chrono_ring', 1]] },
  boss: { chance: 1, items: [['king_crown', 1]] },
  boss2: { chance: 1, items: [['star_crown', 1]] },
  boss3: { chance: 1, items: [['captain_hat', 1]] },
  boss4: { chance: 1, items: [['chrono_hat', 2], ['chrono_ring', 2], ['chrono_sword', 1], ['chrono_cape', 1]] }
};

function rollEquip(type, mult) {
  const table = EQUIP_DROPS[type];
  const m = isFinite(Number(mult)) && Number(mult) > 0 ? Number(mult) : 1;
  if (!table || Math.random() >= Math.min(1, table.chance * m)) return null;
  let total = 0;
  for (const it of table.items) total += it[1];
  let r = Math.random() * total;
  for (const it of table.items) {
    r -= it[1];
    if (r <= 0) return it[0];
  }
  return table.items[0][0];
}

function itemAtk(id) { const it = ITEMS[id]; return it ? (it.atk || 0) : 0; }
function itemHp(id) { const it = ITEMS[id]; return it ? (it.hp || 0) : 0; }

const MAPS = {
  town: {
    id: 'town',
    name: '단풍마을',
    bgArt: 'town',
    width: 2480,
    seed: 1337,
    groundY: 452,
    sky: ['#7fc8f2', '#bfe9ff', '#e8f8ff'],
    grass: '#5cc063', grassDark: '#3f9448', grassHi: '#7cd472',
    soilTop: '#9a6a41', soilBottom: '#63402a',
    hillFar: '#a9d9c6', hillMid: '#88c8a8',
    fog: 'rgba(226,255,236,0.5)',
    ambient: 'leaves',
    platforms: [{ x: 0, y: 452, w: 2480, h: 30, ground: true }],
    ladders: [],
    portals: [
      { x: 36, y: 388, w: 72, h: 64, to: 'my_home', tx: 130, ty: 452, label: '유준의 오두막' },
      { x: 1636, y: 388, w: 72, h: 64, to: 'hill', tx: 150, ty: 452, label: '초록버섯의 언덕' }
    ],
    npcs: [
      { id: 'healer', name: '힐러 마리', x: 470, y: 452, type: 'healer' },
      { id: 'shop', name: '상인 덕팔', x: 742, y: 452, type: 'shop' }
    ],
    /* 4단계: 마을 모닥불 + 수호 단풍나무 */
    campfire: { x: 940, y: 452 },
    guardian: { x: 1450, y: 452 },
    questBoard: { x: 560, y: 452 },
    /* 3단계: 낚시터(연못 + 나무 부두)와 채집 포인트 */
    fishing: { x: 2030, y: 452, w: 396, waterX: 1978, waterW: 486, bobberY: 418, dockY: 452 },
    gathers: [
      { kind: 'herb', x: 360, y: 452 },
      { kind: 'maple_berry', x: 1090, y: 452 },
      { kind: 'herb', x: 1430, y: 452 },
      { kind: 'maple_berry', x: 1905, y: 452 }
    ],
    spawns: [],
    deco: [
      { type: 'house', x: 180, y: 452, s: 1.15 },
      { type: 'house', x: 1060, y: 452, s: 0.95 },
      { type: 'lamp', x: 620, y: 452 },
      { type: 'lamp', x: 880, y: 452 },
      { type: 'cauldron', x: 1210, y: 452 },
      { type: 'fence', x: 1180, y: 452, n: 5 },
      { type: 'fence', x: 1290, y: 452, n: 4 },
      { type: 'sign', x: 1560, y: 452, text: '→ 사냥터' },
      { type: 'sign', x: 1135, y: 452, text: '단풍마을' },
      { type: 'sign', x: 1730, y: 452, text: '낚시터 →' }
    ],
    start: { x: 300, y: 452 },
    hint: '← → 이동 · Alt/Space 점프 · 공중에서 한 번 더 = 2단 점프',
    /* 3단계 — 제9장 빈 의자 */
    storyProps: [
      { id: 'emptyChair', x: 1350, y: 452, label: '빈 의자' }
    ]
  },
  hill: {
    id: 'hill',
    name: '초록버섯의 언덕',
    bgArt: 'hill',
    width: 2100,
    seed: 90210,
    groundY: 452,
    sky: ['#6fb8e8', '#a8e2f7', '#dcf6ec'],
    grass: '#4fae59', grassDark: '#35893f', grassHi: '#6ccb6c',
    soilTop: '#8c5f39', soilBottom: '#54351f',
    hillFar: '#8fc9b8', hillMid: '#6fb494',
    fog: 'rgba(214,246,226,0.42)',
    ambient: 'leaves',
    platforms: [
      { x: 0, y: 452, w: 2100, h: 30, ground: true },
      { x: 200, y: 340, w: 400, h: 14 },
      { x: 468, y: 238, w: 430, h: 14 },
      { x: 1030, y: 352, w: 430, h: 14 },
      { x: 1250, y: 246, w: 380, h: 14 }
    ],
    ladders: [
      { x: 290, top: 340, bottom: 452 },
      { x: 520, top: 238, bottom: 340 },
      { x: 1150, top: 352, bottom: 452 },
      { x: 1330, top: 246, bottom: 352 }
    ],
    portals: [
      { x: 52, y: 388, w: 72, h: 64, to: 'town', tx: 1570, ty: 452, label: '단풍마을' },
      { x: 1538, y: 182, w: 72, h: 64, to: 'boss', tx: 120, ty: 452, label: '버섯 숲 깊은 곳', danger: true },
      { x: 1854, y: 388, w: 72, h: 64, to: 'highland', tx: 140, ty: 452, label: '별빛 단풍 고원' },
      { x: 1970, y: 388, w: 72, h: 64, to: 'root_village', tx: 160, ty: 452, label: '잔뿌리골' }
    ],
    npcs: [],
    gathers: [
      { kind: 'herb', x: 380, y: 340 },
      { kind: 'maple_berry', x: 780, y: 238 },
      { kind: 'herb', x: 1120, y: 352 },
      { kind: 'maple_berry', x: 1790, y: 452 },
      { kind: 'herb', x: 2040, y: 452 }
    ],
    spawns: [
      { type: 'slime', x: 350, y: 340 },
      { type: 'slime', x: 620, y: 452 },
      { type: 'mushroom', x: 700, y: 238 },
      { type: 'mushroom', x: 1180, y: 352 },
      { type: 'pig', x: 1520, y: 452 },
      { type: 'slime', x: 1740, y: 452 },
      { type: 'mushroom', x: 1470, y: 246 },
      { type: 'slime', x: 960, y: 452 }
    ],
    deco: [
      { type: 'sign', x: 170, y: 452, text: '← 마을' },
      { type: 'sign', x: 1500, y: 246, text: '↑ 보스' },
      { type: 'sign', x: 1790, y: 452, text: '별빛 고원 →' },
      { type: 'fence', x: 1620, y: 452, n: 4 },
      { type: 'sluice', x: 1430, y: 452 }
    ],
    /* v15 — 아래 밭으로 물이 넘치는 수문 */
    storyProps: [
      { id: 'sluice', x: 1430, y: 452, label: '잠긴 수문' }
    ],
    start: { x: 150, y: 452 },
    hint: '사다리 앞에서 ↑ / ↓ · 우측 최상단 포탈 = 보스맵'
  },
  boss: {
    id: 'boss',
    name: '버섯 숲 깊은 곳',
    width: 1400,
    seed: 4711,
    groundY: 452,
    sky: ['#16222e', '#203a44', '#2c5450'],
    grass: '#2f6f4c', grassDark: '#1f4d36', grassHi: '#3d8a5e',
    vine: '#26553a', vineHi: '#32704a',
    soilTop: '#4a3a2e', soilBottom: '#2a2018',
    hillFar: '#2f5a55', hillMid: '#24464a',
    fog: 'rgba(120,190,170,0.28)',
    ambient: 'spores',
    night: true,
    platforms: [
      { x: 0, y: 452, w: 1400, h: 30, ground: true },
      { x: 90, y: 330, w: 230, h: 14 },
      { x: 1080, y: 330, w: 230, h: 14 },
      { x: 520, y: 252, w: 360, h: 14 }
    ],
    ladders: [
      { x: 250, top: 330, bottom: 452 },
      { x: 1150, top: 330, bottom: 452 }
    ],
    portals: [{ x: 36, y: 388, w: 72, h: 64, to: 'hill', tx: 1500, ty: 246, label: '초록버섯의 언덕' }],
    npcs: [],
    spawns: [{ type: 'boss', x: 950, y: 452 }],
    deco: [
      { type: 'sign', x: 150, y: 452, text: '← 후퇴' }
    ],
    start: { x: 120, y: 452 },
    hint: '보스: 지면 강타는 점프로 피하세요!'
  },
  highland: {
    id: 'highland',
    name: '별빛 단풍 고원',
    bgArt: 'highland',
    width: 2500,
    seed: 88231,
    groundY: 452,
    sky: ['#211a44', '#3a2f6e', '#6a5aa0'],
    grass: '#5b7fc4', grassDark: '#3a5794', grassHi: '#8fb4ea',
    soilTop: '#4a4a72', soilBottom: '#262640',
    hillFar: '#4a5f92', hillMid: '#3a4b78',
    ridgeFar: '#2f3f6e', ridgeMid: '#26325a',
    fog: 'rgba(170,190,255,0.28)',
    ambient: 'leaves',
    night: true,
    aurora: true,
    platforms: [
      { x: 0, y: 452, w: 2500, h: 30, ground: true },
      { x: 240, y: 350, w: 420, h: 14 },
      { x: 520, y: 250, w: 400, h: 14 },
      { x: 1060, y: 356, w: 460, h: 14 },
      { x: 1320, y: 254, w: 430, h: 14 },
      { x: 1900, y: 330, w: 380, h: 14 }
    ],
    ladders: [
      { x: 300, top: 350, bottom: 452 },
      { x: 600, top: 250, bottom: 350 },
      { x: 1140, top: 356, bottom: 452 },
      { x: 1400, top: 254, bottom: 356 }
    ],
    portals: [
      { x: 44, y: 388, w: 72, h: 64, to: 'hill', tx: 1800, ty: 452, label: '초록버섯의 언덕' },
      { x: 1650, y: 190, w: 72, h: 64, to: 'star_boss', tx: 120, ty: 452, label: '별이 잠든 제단', danger: true },
      { x: 2100, y: 388, w: 72, h: 64, to: 'cloud_road', tx: 150, ty: 452, label: '구름 위의 단풍 길' },
      { x: 2380, y: 388, w: 72, h: 64, to: 'coast', tx: 130, ty: 452, label: '안개 단풍 해안' }
    ],
    npcs: [
      { id: 'soha', name: '별지기 소하', x: 210, y: 452, type: 'starwatcher' }
    ],
    gathers: [
      { kind: 'herb', x: 320, y: 350 },
      { kind: 'maple_berry', x: 660, y: 250 },
      { kind: 'herb', x: 1180, y: 356 },
      { kind: 'maple_berry', x: 1980, y: 330 },
      { kind: 'herb', x: 2320, y: 452 }
    ],
    spawns: [
      { type: 'star_sprite', x: 420, y: 350 },
      { type: 'star_sprite', x: 760, y: 452 },
      { type: 'crystal_golem', x: 980, y: 452 },
      { type: 'star_sprite', x: 1150, y: 356 },
      { type: 'star_sprite', x: 1480, y: 254 },
      { type: 'crystal_golem', x: 1760, y: 452 },
      { type: 'star_sprite', x: 2000, y: 330 },
      { type: 'crystal_golem', x: 2240, y: 452 }
    ],
    deco: [
      { type: 'sign', x: 110, y: 452, text: '← 언덕' },
      { type: 'sign', x: 1600, y: 254, text: '↑ 별의 제단' },
      { type: 'sign', x: 2020, y: 452, text: '구름 길 →' },
      { type: 'lamp', x: 900, y: 452 },
      { type: 'lamp', x: 1700, y: 452 }
    ],
    start: { x: 160, y: 452 },
    hint: '별빛 정령은 별을 쏘고, 골렘은 단단해요 · 별지기 소하는 입구 근처, ↑로 대화'
  },
  star_boss: {
    id: 'star_boss',
    name: '별이 잠든 제단',
    bgArt: 'highland',
    width: 1500,
    seed: 31415,
    groundY: 452,
    sky: ['#120f2c', '#1d1a3e', '#2f2860'],
    grass: '#4b5f9a', grassDark: '#333f70', grassHi: '#6f8ac8',
    soilTop: '#3d3a58', soilBottom: '#1f1d32',
    hillFar: '#3a3a6e', hillMid: '#2a2850',
    vine: '#2b2f56', vineHi: '#3f4580',
    fog: 'rgba(150,160,255,0.24)',
    ambient: 'spores',
    night: true,
    aurora: true,
    platforms: [
      { x: 0, y: 452, w: 1500, h: 30, ground: true },
      { x: 70, y: 330, w: 250, h: 14 },
      { x: 1180, y: 330, w: 250, h: 14 },
      { x: 560, y: 244, w: 380, h: 14 }
    ],
    ladders: [
      { x: 250, top: 330, bottom: 452 },
      { x: 1260, top: 330, bottom: 452 }
    ],
    portals: [
      { x: 36, y: 388, w: 72, h: 64, to: 'highland', tx: 1650, ty: 254, label: '별빛 단풍 고원' }
    ],
    npcs: [],
    spawns: [{ type: 'boss2', x: 1000, y: 452 }],
    deco: [
      { type: 'sign', x: 150, y: 452, text: '← 후퇴' }
    ],
    start: { x: 120, y: 452 },
    hint: '보스: 별빛 탄막은 점프, 장판은 위치를 옮겨 피하세요!'
  },
  coast: {
    id: 'coast',
    name: '안개 단풍 해안',
    bgArt: 'coast',
    width: 2600,
    seed: 58321,
    groundY: 452,
    sky: ['#40596e', '#829ca7', '#bbc9c3'],
    grass: '#547d78', grassDark: '#355a58', grassHi: '#8cb4a4',
    soilTop: '#9c8b70', soilBottom: '#4d5350', soilMid: '#726e61',
    hillFar: '#557681', hillMid: '#426671', ridgeFar: '#405e68', ridgeMid: '#35515c',
    fog: 'rgba(206,226,220,0.52)', ambient: 'mist', night: false, coastArt: true, recommendedLevel: 7,
    platforms: [
      { x: 0, y: 452, w: 2600, h: 30, ground: true },
      { x: 300, y: 356, w: 350, h: 14 },
      { x: 760, y: 272, w: 360, h: 14 },
      { x: 1220, y: 350, w: 400, h: 14 },
      { x: 1700, y: 276, w: 350, h: 14 }
    ],
    ladders: [
      { x: 385, top: 356, bottom: 452 }, { x: 850, top: 272, bottom: 356 },
      { x: 1370, top: 350, bottom: 452 }, { x: 1810, top: 276, bottom: 350 }
    ],
    portals: [
      { x: 34, y: 388, w: 72, h: 64, to: 'highland', tx: 2310, ty: 452, label: '별빛 단풍 고원' },
      { x: 2490, y: 388, w: 72, h: 64, to: 'shipwreck', tx: 120, ty: 452, label: '난파된 해적선', danger: true },
      { x: 380, y: 292, w: 72, h: 64, to: 'tide_port', tx: 160, ty: 452, label: '물때포구' }
    ],
    npcs: [
      { id: 'noeul', name: '등대지기 노을', x: 1630, y: 452, type: 'lighthouse' }
    ],
    fishing: { x: 2070, y: 452, w: 350, waterX: 1980, waterW: 440, bobberY: 420, dockY: 452 },
    gathers: [
      { kind: 'fog_shell', x: 500, y: 356 },
      { kind: 'sea_glass', x: 960, y: 272 },
      { kind: 'fog_shell', x: 1480, y: 350 },
      { kind: 'drift_score', x: 1800, y: 276 }
    ],
    spawns: [
      { type: 'mist_crab', x: 640, y: 452 }, { type: 'wraith_sailor', x: 1060, y: 452 },
      { type: 'mist_crab', x: 1510, y: 350 }, { type: 'wraith_sailor', x: 1880, y: 452 },
      { type: 'mist_crab', x: 2230, y: 452 }
    ],
    deco: [
      { type: 'buoy', x: 220, y: 452 }, { type: 'anchor', x: 1130, y: 452 },
      { type: 'driftwood', x: 1600, y: 452 }, { type: 'lighthouse', x: 2390, y: 452 },
      { type: 'sign', x: 170, y: 452, text: '← 고원' }, { type: 'sign', x: 2320, y: 452, text: '해적선 →' },
      { type: 'sign', x: 1510, y: 452, text: '등대지기 노을' }
    ],
    start: { x: 130, y: 452 },
    hint: 'Lv.7+ 권장 · 등대지기 노을은 해안 가운데, ↑로 대화 · 오른쪽은 난파선'
  },
  shipwreck: {
    id: 'shipwreck',
    name: '난파된 해적선',
    bgArt: 'shipwreck',
    width: 1700,
    seed: 77301,
    groundY: 452,
    sky: ['#101925', '#1c2d3b', '#344450'],
    grass: '#4f6262', grassDark: '#2d4145', grassHi: '#82948a',
    soilTop: '#74543a', soilBottom: '#302923', soilMid: '#513c2e',
    hillFar: '#263b49', hillMid: '#20313e', ridgeFar: '#1a2b3a', ridgeMid: '#192833',
    fog: 'rgba(178,203,207,0.42)', ambient: 'mist', night: true, coastArt: true,
    platforms: [
      { x: 0, y: 452, w: 1700, h: 30, ground: true },
      { x: 130, y: 360, w: 430, h: 16 }, { x: 650, y: 300, w: 390, h: 16 },
      { x: 1120, y: 360, w: 430, h: 16 }, { x: 720, y: 236, w: 230, h: 14 }
    ],
    ladders: [
      { x: 260, top: 360, bottom: 452 }, { x: 760, top: 236, bottom: 300 },
      { x: 1320, top: 360, bottom: 452 }
    ],
    portals: [{ x: 36, y: 388, w: 72, h: 64, to: 'coast', tx: 2460, ty: 452, label: '안개 단풍 해안' }],
    npcs: [], gathers: [], fishing: null,
    spawns: [{ type: 'boss3', x: 1050, y: 452 }],
    deco: [
      { type: 'mast', x: 830, y: 452 }, { type: 'anchor', x: 400, y: 452 },
      { type: 'lifeboat', x: 1280, y: 300 }, { type: 'sign', x: 160, y: 452, text: '← 해안으로' }
    ],
    start: { x: 120, y: 452 },
    hint: '유령 선장 루카의 공격을 피하고, HP 15% 이하에서 E로 답하세요'
  },
  /* ============================================================
     3차 — 신규 고레벨 지역
       구름 위의 단풍 길(Lv.20~28) → 잊혀진 시계탑(Lv.28~36) → 성소 제단(레이드)
     ============================================================ */
  cloud_road: {
    id: 'cloud_road',
    name: '구름 위의 단풍 길',
    bgArt: 'cloud_road',
    width: 2900,
    seed: 64127,
    groundY: 452,
    sky: ['#7fc8f2', '#bfe9ff', '#ffe8cc'],
    grass: '#d98a54', grassDark: '#a85f36', grassHi: '#f0b078',
    soilTop: '#b98a63', soilBottom: '#6e523f', soilMid: '#94705a',
    hillFar: '#cfe4f2', hillMid: '#b8d6ea',
    fog: 'rgba(255,246,230,0.5)',
    ambient: 'leaves',
    recommendedLevel: 20,
    platforms: [
      { x: 0, y: 452, w: 2900, h: 30, ground: true },
      { x: 240, y: 356, w: 380, h: 14 },
      { x: 720, y: 300, w: 420, h: 14 },
      { x: 1180, y: 366, w: 440, h: 14 },
      { x: 1500, y: 262, w: 400, h: 14 },
      { x: 2020, y: 340, w: 420, h: 14 },
      { x: 2440, y: 268, w: 330, h: 14 }
    ],
    ladders: [
      { x: 300, top: 356, bottom: 452 },
      { x: 790, top: 300, bottom: 356 },
      { x: 1250, top: 366, bottom: 452 },
      { x: 1580, top: 262, bottom: 366 },
      { x: 2090, top: 340, bottom: 452 },
      { x: 2500, top: 268, bottom: 340 }
    ],
    portals: [
      { x: 36, y: 388, w: 72, h: 64, to: 'highland', tx: 2120, ty: 452, label: '별빛 단풍 고원' },
      { x: 2790, y: 388, w: 72, h: 64, to: 'clocktower', tx: 140, ty: 452, label: '잊혀진 시계탑', danger: true },
      { x: 1420, y: 302, w: 72, h: 64, to: 'mail_stop', tx: 160, ty: 452, label: '바람우편정거장' }
    ],
    npcs: [
      { id: 'haram', name: '하늘 우편배달부 하람', x: 1720, y: 452, type: 'postman' }
    ],
    gathers: [],
    spawns: [
      { type: 'cloud_spirit', x: 460, y: 356 },
      { type: 'sky_knight', x: 640, y: 452 },
      { type: 'cloud_spirit', x: 880, y: 300 },
      { type: 'sky_knight', x: 1080, y: 452 },
      { type: 'cloud_spirit', x: 1320, y: 366 },
      { type: 'sky_knight', x: 1620, y: 262 },
      { type: 'cloud_spirit', x: 1880, y: 452 },
      { type: 'sky_knight', x: 2180, y: 340 },
      { type: 'cloud_spirit', x: 2520, y: 268 }
    ],
    deco: [
      { type: 'sign', x: 170, y: 452, text: '← 고원' },
      { type: 'sign', x: 1600, y: 452, text: '하늘 우편배달부 하람' },
      { type: 'sign', x: 2700, y: 452, text: '시계탑 →' },
      { type: 'lamp', x: 980, y: 452 },
      { type: 'lamp', x: 1960, y: 452 }
    ],
    start: { x: 150, y: 452 },
    hint: 'Lv.20+ 권장 · 하늘 우편배달부 하람은 길 중턱, ↑로 대화 · 오른쪽 시계탑으로'
  },
  clocktower: {
    id: 'clocktower',
    name: '잊혀진 시계탑',
    bgArt: 'clocktower',
    width: 1900,
    seed: 51893,
    groundY: 452,
    sky: ['#101a2c', '#1c2c46', '#33465c'],
    grass: '#b98a54', grassDark: '#8a5f38', grassHi: '#d8b074',
    soilTop: '#6b4a30', soilBottom: '#3d2a1b', soilMid: '#57402c',
    hillFar: '#24374c', hillMid: '#1c2c3e',
    vine: '#3d3346', vineHi: '#5a4a60',
    fog: 'rgba(180,200,230,0.22)',
    ambient: 'spores',
    night: true,
    recommendedLevel: 28,
    platforms: [
      { x: 0, y: 452, w: 1900, h: 30, ground: true },
      { x: 80, y: 356, w: 520, h: 16 },
      { x: 700, y: 356, w: 520, h: 16 },
      { x: 1320, y: 356, w: 520, h: 16 },
      { x: 260, y: 268, w: 480, h: 16 },
      { x: 900, y: 268, w: 440, h: 16 },
      { x: 1440, y: 268, w: 400, h: 16 },
      { x: 560, y: 182, w: 700, h: 16 }
    ],
    ladders: [
      { x: 340, top: 356, bottom: 452 },
      { x: 820, top: 356, bottom: 452 },
      { x: 1440, top: 356, bottom: 452 },
      { x: 300, top: 268, bottom: 356 },
      { x: 960, top: 268, bottom: 356 },
      { x: 1500, top: 268, bottom: 356 },
      { x: 620, top: 182, bottom: 268 },
      { x: 1180, top: 182, bottom: 268 }
    ],
    portals: [
      { x: 36, y: 388, w: 72, h: 64, to: 'cloud_road', tx: 2760, ty: 452, label: '구름 위의 단풍 길' },
      { x: 1760, y: 118, w: 72, h: 64, to: 'sanctum', tx: 130, ty: 452, label: '성소 제단', danger: true }
    ],
    storyProps: [
      { id: 'bell', x: 900, y: 182, label: '계절종' },
      { id: 'scoreTable', x: 700, y: 182, label: '종루의 악보대' }
    ],
    npcs: [
      { id: 'dodam', name: '태엽장이 도담', x: 1150, y: 356, type: 'clockwright' }
    ],
    gathers: [],
    spawns: [
      { type: 'clock_doll', x: 480, y: 356 },
      { type: 'clock_guard', x: 780, y: 452 },
      { type: 'clock_doll', x: 980, y: 356 },
      { type: 'clock_guard', x: 1360, y: 356 },
      { type: 'clock_doll', x: 560, y: 268 },
      { type: 'clock_guard', x: 1120, y: 268 },
      { type: 'clock_doll', x: 1560, y: 268 },
      { type: 'clock_guard', x: 900, y: 182 }
    ],
    deco: [
      { type: 'sign', x: 150, y: 452, text: '← 구름 길' },
      { type: 'sign', x: 1020, y: 356, text: '태엽장이 도담' },
      { type: 'sign', x: 1660, y: 268, text: '↑ 성소 제단' },
      { type: 'lamp', x: 700, y: 452 },
      { type: 'lamp', x: 1200, y: 356 }
    ],
    start: { x: 140, y: 452 },
    hint: 'Lv.28+ 권장 · 태엽장이 도담은 2층 오른쪽, ↑로 대화 · 꼭대기 오른쪽 = 성소 제단'
  },
  sanctum: {
    id: 'sanctum',
    name: '성소 제단',
    bgArt: 'sanctum',
    width: 1600,
    seed: 90217,
    groundY: 452,
    sky: ['#1a1440', '#2c2470', '#5a4a9a'],
    grass: '#e4dcc0', grassDark: '#b8ac86', grassHi: '#fff6dc',
    soilTop: '#cfc6ae', soilBottom: '#8f8772', soilMid: '#b8ae94',
    hillFar: '#5a5a9a', hillMid: '#44447e',
    fog: 'rgba(210,220,255,0.28)',
    ambient: 'spores',
    night: true,
    aurora: true,
    recommendedLevel: 30,
    platforms: [
      { x: 0, y: 452, w: 1600, h: 30, ground: true },
      { x: 70, y: 336, w: 300, h: 14 },
      { x: 1230, y: 336, w: 300, h: 14 },
      { x: 640, y: 250, w: 320, h: 14 }
    ],
    ladders: [
      { x: 280, top: 336, bottom: 452 },
      { x: 1290, top: 336, bottom: 452 },
      { x: 700, top: 250, bottom: 336 }
    ],
    portals: [
      { x: 36, y: 388, w: 72, h: 64, to: 'clocktower', tx: 1690, ty: 182, label: '잊혀진 시계탑' },
      /* 3단계 — 성소 아래 잔향의 마을 */
      { x: 1492, y: 388, w: 72, h: 64, to: 'echo_village', tx: 160, ty: 452, label: '잔향의 마을' }
    ],
    npcs: [],
    gathers: [],
    spawns: [{ type: 'boss4', x: 1080, y: 452 }],
    deco: [
      { type: 'sign', x: 160, y: 452, text: '← 후퇴' },
      { type: 'lamp', x: 400, y: 452 },
      { type: 'lamp', x: 1200, y: 452 }
    ],
    start: { x: 120, y: 452 },
    hint: '시간의 수호자 크로노스 — 멈춘 시간에는 E 선율로 공명하고, HP 12%에서 연주로 마무리하세요'
  },
  /* ============================================================
     3번 — 유준의 오두막 (마당 · 텃밭) 과 집 안
   ============================================================ */
  my_home: {
    id: 'my_home',
    name: '유준의 오두막',
    bgArt: 'home',
    width: 1600,
    seed: 33017,
    groundY: 452,
    sky: ['#ffd9a0', '#ffe8c4', '#fff6e0'],
    grass: '#5cc063', grassDark: '#3f9448', grassHi: '#8fe07a',
    soilTop: '#9a6a41', soilBottom: '#63402a', soilMid: '#7d5433',
    hillFar: '#a9c9b6', hillMid: '#8ab89c',
    fog: 'rgba(255,240,214,0.42)',
    recommendedLevel: 1,
    platforms: [{ x: 0, y: 452, w: 1600, h: 30, ground: true }],
    ladders: [],
    portals: [
      { x: 36, y: 388, w: 72, h: 64, to: 'town', tx: 170, ty: 452, label: '단풍마을' },
      { x: 470, y: 388, w: 60, h: 64, to: 'home_room', tx: 150, ty: 452, label: '집 안' }
    ],
    npcs: [],
    gathers: [],
    spawns: [],
    home: {
      cabin: { x: 500, y: 452, s: 1.2 },
      plots: [
        { x: 880, y: 452 }, { x: 990, y: 452 }, { x: 1100, y: 452 },
        { x: 1210, y: 452 }, { x: 1320, y: 452 }, { x: 1430, y: 452 }
      ],
      mailbox: { x: 820, y: 452 }
    },
    deco: [
      { type: 'sign', x: 230, y: 452, text: '← 단풍마을' },
      { type: 'sign', x: 690, y: 452, text: '유준의 오두막' },
      { type: 'fence', x: 1490, y: 452, n: 3 },
      { type: 'lamp', x: 760, y: 452 },
      { type: 'saleBox', x: 640, y: 452 }
    ],
    /* v15 — 시나리오 1단계: 오두막 문 · 매각 상자 */
    storyProps: [
      { id: 'door', x: 500, y: 452, label: '문짝 · 경첩' },
      { id: 'boxes', x: 640, y: 452, label: '매각 상자' },
      { id: 'buyerCar', x: 1180, y: 452, label: '매수인의 차' },
      /* 3단계 — 제12장 첫 편지 */
      { id: 'homeMailbox', x: 820, y: 452, label: '오두막 우편함' }
    ],
    start: { x: 130, y: 452 },
    hint: '문 앞에서 ↑ 집 안으로 · 텃밭 앞에서 ↑ · H 내 집 가구/텃밭/트로피'
  },
  home_room: {
    id: 'home_room',
    name: '유준의 오두막 · 안',
    bgArt: 'home_room',
    interior: true,
    width: 1200,
    seed: 33018,
    groundY: 452,
    sky: ['#3a2618', '#4a3220', '#5a3d26'],
    grass: '#a8743e', grassDark: '#7d5433', grassHi: '#c99a5e',
    soilTop: '#8a5a35', soilBottom: '#5b3a21',
    platforms: [{ x: 0, y: 452, w: 1200, h: 30, ground: true }],
    ladders: [],
    portals: [
      { x: 60, y: 388, w: 72, h: 64, to: 'my_home', tx: 560, ty: 452, label: '마당으로' }
    ],
    npcs: [],
    gathers: [],
    spawns: [],
    homeRoom: {
      window: { x: 640, y: 300 },
      shelf: { x: 880, y: 236 },
      slots: {
        wall_left: { x: 300, y: 452 },
        wall_right: { x: 1100, y: 452 },
        floor_left: { x: 470, y: 452 },
        floor_right: { x: 760, y: 452 }
      },
      rug: { x: 600, y: 452 }
    },
    deco: [
      { type: 'shoeRack', x: 250, y: 452 },
      { type: 'practiceBoard', x: 640, y: 452 }
    ],
    /* v15 — 신발장 아래 악보 표지 · 연습판 */
    storyProps: [
      { id: 'shoeRack', x: 250, y: 452, label: '신발장 아래' },
      { id: 'board', x: 640, y: 452, label: '연습판' }
    ],
    start: { x: 150, y: 452 },
    hint: '가구 앞에서 ↑ 또는 H · 트로피 선반에서 ↑ · 왼쪽으로 나가면 마당'
  },
  /* ============================================================
       2단계 — 신규 거점 3곳 · 보스 거점 3곳 (5~8장)
         bg 원화: bg-root_village / bg-tide_port / bg-mail_stop
     ============================================================ */
  root_village: {
    id: 'root_village',
    name: '잔뿌리골',
    bgArt: 'root_village',
    width: 2300,
    seed: 52071,
    groundY: 452,
    sky: ['#8fd0ee', '#c8ecf5', '#f2fbe6'],
    grass: '#5fbf6c', grassDark: '#3f9a52', grassHi: '#8ede88',
    soilTop: '#8e6742', soilBottom: '#5a3f28',
    hillFar: '#a9d9b8', hillMid: '#7fc79a',
    fog: 'rgba(220,248,232,0.32)',
    ambient: 'leaves',
    recommendedLevel: 6,
    platforms: [
      { x: 0, y: 452, w: 2300, h: 30, ground: true },
      { x: 240, y: 356, w: 380, h: 14 },
      { x: 700, y: 300, w: 340, h: 14 },
      { x: 1150, y: 366, w: 420, h: 14 },
      { x: 1680, y: 300, w: 380, h: 14 }
    ],
    ladders: [
      { x: 300, top: 356, bottom: 452 },
      { x: 760, top: 300, bottom: 356 },
      { x: 1220, top: 366, bottom: 452 },
      { x: 1740, top: 300, bottom: 366 }
    ],
    portals: [
      { x: 36, y: 388, w: 72, h: 64, to: 'hill', tx: 1900, ty: 452, label: '초록버섯의 언덕' },
      { x: 2180, y: 388, w: 72, h: 64, to: 'root_boss', tx: 120, ty: 452, label: '본수로 수문', danger: true }
    ],
    npcs: [
      { id: 'danbi', name: '수로지기 단비', x: 520, y: 452, type: 'danbi' }
    ],
    gathers: [
      { kind: 'herb', x: 360, y: 356 },
      { kind: 'reed_fiber', x: 820, y: 300 },
      { kind: 'reed_fiber', x: 1290, y: 366 },
      { kind: 'maple_berry', x: 1820, y: 300 }
    ],
    spawns: [
      { type: 'slime', x: 700, y: 452 },
      { type: 'mushroom', x: 1000, y: 452 },
      { type: 'slime', x: 1420, y: 452 },
      { type: 'pig', x: 1780, y: 452 }
    ],
    deco: [
      { type: 'sign', x: 150, y: 452, text: '← 언덕' },
      { type: 'sign', x: 2050, y: 452, text: '수문 →' },
      { type: 'sign', x: 430, y: 452, text: '수로지기 단비' },
      { type: 'fence', x: 900, y: 452, n: 4 },
      { type: 'lamp', x: 1300, y: 452 }
    ],
    storyProps: [
      { id: 'rootSluice', x: 1560, y: 452, label: '갈라진 물길' },
      { id: 'saplings', x: 780, y: 452, label: '어린 묘목' }
    ],
    start: { x: 150, y: 452 },
    hint: 'Lv.6+ 권장 · 단비에게 ↑로 말 걸기 · 물길을 따라 오른쪽 수문으로'
  },
  root_boss: {
    id: 'root_boss',
    name: '잔뿌리골 · 본수로 수문',
    bgArt: 'root_village',
    width: 1400,
    seed: 52072,
    groundY: 452,
    sky: ['#6fbfa8', '#a8e0c8', '#e6fbe8'],
    grass: '#4fa86a', grassDark: '#357a4c', grassHi: '#7fd08a',
    soilTop: '#7a5a3c', soilBottom: '#4a3524',
    fog: 'rgba(200,240,230,0.28)',
    ambient: 'spores',
    platforms: [
      { x: 0, y: 452, w: 1400, h: 30, ground: true },
      { x: 90, y: 330, w: 260, h: 14 },
      { x: 1060, y: 330, w: 260, h: 14 },
      { x: 540, y: 252, w: 320, h: 14 }
    ],
    ladders: [
      { x: 250, top: 330, bottom: 452 },
      { x: 1130, top: 330, bottom: 452 }
    ],
    portals: [{ x: 36, y: 388, w: 72, h: 64, to: 'root_village', tx: 2100, ty: 452, label: '잔뿌리골' }],
    npcs: [],
    spawns: [{ type: 'boss_water', x: 980, y: 452 }],
    deco: [
      { type: 'sign', x: 150, y: 452, text: '← 마을' }
    ],
    start: { x: 120, y: 452 },
    hint: '물빛의 낮은 박으로 골잠이를 진정시키세요 (E)'
  },
  tide_port: {
    id: 'tide_port',
    name: '물때포구',
    bgArt: 'tide_port',
    width: 2500,
    seed: 61409,
    groundY: 452,
    sky: ['#4a6a80', '#8aa8b4', '#d8c8b0'],
    grass: '#5a7f7c', grassDark: '#3c5c5c', grassHi: '#8fb4a8',
    soilTop: '#8a7a64', soilBottom: '#4a4a48',
    hillFar: '#5f7f8c', hillMid: '#486872',
    fog: 'rgba(208,226,224,0.50)',
    ambient: 'mist',
    recommendedLevel: 8,
    platforms: [
      { x: 0, y: 452, w: 2500, h: 30, ground: true },
      { x: 300, y: 356, w: 360, h: 14 },
      { x: 760, y: 272, w: 380, h: 14 },
      { x: 1250, y: 350, w: 420, h: 14 },
      { x: 1780, y: 272, w: 360, h: 14 }
    ],
    ladders: [
      { x: 380, top: 356, bottom: 452 },
      { x: 840, top: 272, bottom: 356 },
      { x: 1320, top: 350, bottom: 452 },
      { x: 1840, top: 272, bottom: 350 }
    ],
    portals: [
      { x: 36, y: 388, w: 72, h: 64, to: 'coast', tx: 1300, ty: 350, label: '안개 단풍 해안' },
      { x: 2060, y: 388, w: 72, h: 64, to: 'tide_reef', tx: 120, ty: 452, label: '암초 앞 바다', danger: true },
      { x: 2380, y: 388, w: 72, h: 64, to: 'shipwreck', tx: 120, ty: 452, label: '난파된 해적선', danger: true }
    ],
    npcs: [
      { id: 'sundeok', name: '선착장 관리인 순덕', x: 470, y: 452, type: 'sundeok' },
      { id: 'hyeonbok', name: '인양공 현복', x: 900, y: 452, type: 'hyeonbok' }
    ],
    gathers: [
      { kind: 'sea_glass', x: 420, y: 356 },
      { kind: 'tide_glass', x: 900, y: 272 },
      { kind: 'fog_shell', x: 1400, y: 350 },
      { kind: 'tide_glass', x: 1900, y: 272 }
    ],
    spawns: [
      { type: 'mist_crab', x: 700, y: 452 },
      { type: 'wraith_sailor', x: 1150, y: 452 },
      { type: 'mist_crab', x: 1600, y: 452 },
      { type: 'wraith_sailor', x: 1980, y: 452 }
    ],
    deco: [
      { type: 'sign', x: 150, y: 452, text: '← 해안' },
      { type: 'sign', x: 1960, y: 452, text: '암초 →' },
      { type: 'sign', x: 800, y: 452, text: '인양공 현복' },
      { type: 'buoy', x: 1180, y: 452 },
      { type: 'anchor', x: 2200, y: 452 },
      { type: 'lighthouse', x: 2350, y: 452 },
      { type: 'lamp', x: 640, y: 452 }
    ],
    storyProps: [
      { id: 'tideLantern1', x: 1120, y: 452, label: '육지 유도등 1' },
      { id: 'tideLantern2', x: 1520, y: 452, label: '육지 유도등 2' },
      { id: 'tideLantern3', x: 1920, y: 452, label: '육지 유도등 3' },
      /* 3단계 — 제9장 첫 출항 */
      { id: 'returnShip', x: 2260, y: 452, label: '돌아오는 배' }
    ],
    start: { x: 150, y: 452 },
    hint: 'Lv.8+ 권장 · 순덕·현복에게 ↑로 말 걸기 · 유도등 세 개를 밝히세요'
  },
  tide_reef: {
    id: 'tide_reef',
    name: '물때포구 · 암초 앞 바다',
    bgArt: 'tide_port',
    width: 1500,
    seed: 61410,
    groundY: 452,
    sky: ['#2e4658', '#5a7f90', '#9fb4b4'],
    grass: '#4a6a6c', grassDark: '#2f4a50', grassHi: '#7fa0a0',
    soilTop: '#6a6a62', soilBottom: '#3a3a38',
    fog: 'rgba(190,214,216,0.52)',
    ambient: 'mist',
    platforms: [
      { x: 0, y: 452, w: 1500, h: 30, ground: true },
      { x: 120, y: 340, w: 300, h: 14 },
      { x: 1050, y: 340, w: 320, h: 14 },
      { x: 560, y: 250, w: 380, h: 14 }
    ],
    ladders: [
      { x: 260, top: 340, bottom: 452 },
      { x: 1120, top: 340, bottom: 452 }
    ],
    portals: [{ x: 36, y: 388, w: 72, h: 64, to: 'tide_port', tx: 2000, ty: 452, label: '물때포구' }],
    npcs: [],
    spawns: [{ type: 'boss_whale', x: 980, y: 452 }],
    deco: [{ type: 'sign', x: 150, y: 452, text: '← 포구' }],
    start: { x: 120, y: 452 },
    hint: '뱃노래로 등대 신호에 응답하세요 (E)'
  },
  mail_stop: {
    id: 'mail_stop',
    name: '바람우편정거장',
    bgArt: 'mail_stop',
    width: 2200,
    seed: 72511,
    groundY: 452,
    sky: ['#9fc8e8', '#d8e8f4', '#fff0d0'],
    grass: '#c8a070', grassDark: '#9a7448', grassHi: '#e6c090',
    soilTop: '#a8845e', soilBottom: '#6a5238',
    hillFar: '#cfe0ee', hillMid: '#b8d0e6',
    fog: 'rgba(255,240,220,0.46)',
    ambient: 'leaves',
    recommendedLevel: 20,
    platforms: [
      { x: 0, y: 452, w: 2200, h: 30, ground: true },
      { x: 280, y: 356, w: 360, h: 14 },
      { x: 740, y: 270, w: 380, h: 14 },
      { x: 1240, y: 350, w: 400, h: 14 },
      { x: 1720, y: 272, w: 360, h: 14 }
    ],
    ladders: [
      { x: 350, top: 356, bottom: 452 },
      { x: 810, top: 270, bottom: 356 },
      { x: 1310, top: 350, bottom: 452 },
      { x: 1780, top: 272, bottom: 350 }
    ],
    portals: [
      { x: 36, y: 388, w: 72, h: 64, to: 'cloud_road', tx: 2700, ty: 452, label: '구름 위의 단풍 길' },
      { x: 1880, y: 388, w: 72, h: 64, to: 'mail_storm', tx: 120, ty: 452, label: '폭풍 우편함', danger: true },
      { x: 2090, y: 388, w: 72, h: 64, to: 'clocktower', tx: 140, ty: 452, label: '잊혀진 시계탑', danger: true }
    ],
    npcs: [
      { id: 'isol', name: '반송 담당 이솔', x: 520, y: 452, type: 'isol' },
      { id: 'haram', name: '하늘 우편배달부 하람', x: 980, y: 452, type: 'postman' }
    ],
    gathers: [
      { kind: 'envelope_paper', x: 420, y: 356 },
      { kind: 'envelope_paper', x: 860, y: 270 },
      { kind: 'cloud_veil', x: 1360, y: 350 }
    ],
    spawns: [
      { type: 'cloud_spirit', x: 700, y: 452 },
      { type: 'sky_knight', x: 1120, y: 452 },
      { type: 'cloud_spirit', x: 1520, y: 452 }
    ],
    deco: [
      { type: 'sign', x: 150, y: 452, text: '← 구름 길' },
      { type: 'sign', x: 1780, y: 452, text: '시계탑 →' },
      { type: 'sign', x: 420, y: 452, text: '반송 담당 이솔' },
      { type: 'lamp', x: 1180, y: 452 },
      { type: 'lamp', x: 1620, y: 452 }
    ],
    storyProps: [
      { id: 'envelope1', x: 1150, y: 452, label: '날린 봉투 1' },
      { id: 'envelope2', x: 1500, y: 452, label: '날린 봉투 2' },
      { id: 'envelope3', x: 1750, y: 300, label: '날린 봉투 3' },
      { id: 'postbox', x: 1300, y: 452, label: '반송함' }
    ],
    start: { x: 150, y: 452 },
    hint: 'Lv.20+ 권장 · 이솔·하람에게 ↑로 말 걸기 · 봉투를 주워 말리세요'
  },
  mail_storm: {
    id: 'mail_storm',
    name: '바람우편정거장 · 폭풍 우편함',
    bgArt: 'mail_stop',
    width: 1400,
    seed: 72512,
    groundY: 452,
    sky: ['#7a8fa8', '#b8c8d8', '#e8e0d0'],
    grass: '#b08c60', grassDark: '#846648', grassHi: '#d8b088',
    soilTop: '#94744f', soilBottom: '#5e4830',
    fog: 'rgba(240,236,226,0.44)',
    ambient: 'mist',
    platforms: [
      { x: 0, y: 452, w: 1400, h: 30, ground: true },
      { x: 100, y: 340, w: 280, h: 14 },
      { x: 1040, y: 340, w: 280, h: 14 },
      { x: 540, y: 250, w: 340, h: 14 }
    ],
    ladders: [
      { x: 240, top: 340, bottom: 452 },
      { x: 1100, top: 340, bottom: 452 }
    ],
    portals: [{ x: 36, y: 388, w: 72, h: 64, to: 'mail_stop', tx: 1800, ty: 452, label: '바람우편정거장' }],
    npcs: [],
    spawns: [{ type: 'boss_mail', x: 980, y: 452 }],
    deco: [{ type: 'sign', x: 150, y: 452, text: '← 정거장' }],
    start: { x: 120, y: 452 },
    hint: '출발 박과 돌아오는 박을 이어 호롱을 진정시키세요 (E)'
  },
  /* ============================================================
     3단계 — 성소 아래 거꾸로 된 마을 「잔향의 마을」 (제10장)
       지붕이 발밑(천장)에 매달려 있고, 우물물이 위로 떨어진다.
       주민은 같은 말을 같은 자리에서 반복하고, 공방에 조율사가 있다.
     ============================================================ */
  echo_village: {
    id: 'echo_village',
    name: '잔향의 마을',
    bgArt: 'echo_village',
    echo: true,
    width: 2200,
    seed: 61117,
    groundY: 452,
    sky: ['#101a3a', '#1e2c58', '#4a6a8a'],
    grass: '#7fd8d0', grassDark: '#4a9a9a', grassHi: '#c8fff4',
    soilTop: '#5a6a86', soilBottom: '#2a3450',
    hillFar: '#3a5a78', hillMid: '#2a4666',
    fog: 'rgba(150,220,230,0.30)',
    ambient: 'floatUp',
    night: true,
    recommendedLevel: 25,
    platforms: [
      { x: 0, y: 452, w: 2200, h: 30, ground: true },
      { x: 220, y: 346, w: 340, h: 14 },
      { x: 640, y: 252, w: 320, h: 14 },
      { x: 1080, y: 352, w: 380, h: 14 },
      { x: 1540, y: 268, w: 340, h: 14 },
      { x: 1920, y: 360, w: 220, h: 14 }
    ],
    ladders: [
      { x: 280, top: 346, bottom: 452 },
      { x: 700, top: 252, bottom: 346 },
      { x: 1140, top: 352, bottom: 452 },
      { x: 1600, top: 268, bottom: 352 }
    ],
    portals: [
      { x: 36, y: 388, w: 72, h: 64, to: 'sanctum', tx: 1460, ty: 452, label: '성소 제단' }
    ],
    npcs: [
      { id: 'echo_danbi', name: '잔향 · 단비', x: 620, y: 452, type: 'echo_danbi' },
      { id: 'echo_isol', name: '잔향 · 이솔', x: 980, y: 452, type: 'echo_isol' },
      { id: 'tuner', name: '악기장 조율사', x: 1440, y: 452, type: 'tuner' },
      { id: 'echo_hyeonbok', name: '잔향 · 현복', x: 1830, y: 452, type: 'echo_hyeonbok' }
    ],
    gathers: [
      { kind: 'time_shard', x: 400, y: 346 },
      { kind: 'time_shard', x: 1300, y: 352 },
      { kind: 'cloud_veil', x: 1700, y: 268 }
    ],
    spawns: [],
    deco: [
      { type: 'sign', x: 150, y: 452, text: '← 성소 제단' },
      { type: 'sign', x: 1140, y: 452, text: '악기장의 공방 →' },
      { type: 'hangHouse', x: 280, y: 236, s: 0.68 },
      { type: 'hangHouse', x: 820, y: 246, s: 0.58 },
      { type: 'hangHouse', x: 1900, y: 228, s: 0.62 },
      { type: 'hangLamp', x: 520, y: 150 },
      { type: 'hangLamp', x: 1160, y: 140 },
      { type: 'hangLamp', x: 2000, y: 156 },
      { type: 'lamp', x: 1420, y: 452 }
    ],
    storyProps: [
      { id: 'workbench', x: 1560, y: 452, label: '공방 작업대' }
    ],
    start: { x: 160, y: 452 },
    hint: '같은 말을 반복하는 주민들 사이로, 공방의 조율사를 찾으세요'
  }
};

function expNeedFor(level) {
  return 25 + level * 20;
}

/* ============================================================
   v14 — 내실 중심 성장
     · 자유 스탯(AP) 분배를 없앤다. 레벨업은 소폭의 기본 성장만 준다
     · 스펙의 본체는 장비·강화 / 장신구·세트 / 도감 / 보스 트로피 /
       모닥불(마을 업그레이드) / 요리·버프 같은 '내실'이다
     · v13 이하 세이브는 투자했던 힘·민첩·AP를 '이전 수련 기록'으로
       환산해 조금만 남기고 정규화한다 (Save.migrate)
   ============================================================ */
const ATK_BASE = 8;            // Lv.1 기본 공격력
const ATK_PER_LEVEL = 0.55;    // 레벨 1당 — 소수는 버림 (Lv.19 → +9)
const HP_BASE = 60;
const HP_PER_LEVEL = 14;
const LEGACY_POINT_CAP = 150;  // 이전 세이브 정규화 상한

/** 레벨 기본 공격력 (자유 스탯 없음) */
function baseAtkFor(level) {
  return ATK_BASE + Math.floor((Math.max(1, Math.floor(Number(level) || 1)) - 1) * ATK_PER_LEVEL);
}
/** 레벨 기본 최대HP */
function baseHpFor(level) {
  return HP_BASE + (Math.max(1, Math.floor(Number(level) || 1)) - 1) * HP_PER_LEVEL;
}
/** 예전 세이브의 스탯 투자분을 '이전 수련 기록' 보너스로 환산한다 */
function legacyFromPoints(points) {
  const p = Math.max(0, Math.min(LEGACY_POINT_CAP, Math.floor(Number(points) || 0)));
  return { points: p, atk: Math.floor(p / 25), hp: Math.floor(p / 10) * 4 };
}
/** 세이브에 남은 옛 스탯 필드 → 이전 수련 기록 */
function legacyFromSave(d) {
  const src = d || {};
  const pts = Math.max(0, Math.floor(Number(src.str) || 0) - 4)
    + Math.max(0, Math.floor(Number(src.dex) || 0) - 4)
    + Math.max(0, Math.floor(Number(src.hpBonus) || 0))
    + Math.max(0, Math.floor(Number(src.ap) || 0));
  const legacy = legacyFromPoints(pts);
  return { points: legacy.points, atk: legacy.atk, hp: legacy.hp };
}
/** 저장된 legacy 값 정규화 */
function normalizeLegacy(raw) {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const p = Math.max(0, Math.min(LEGACY_POINT_CAP, Math.floor(Number(src.points) || 0)));
  if (!p) return { points: 0, atk: 0, hp: 0 };
  const legacy = legacyFromPoints(p);
  return legacy;
}

const COMBO_MULT = [1, 1.1, 1.5];
const COMBO_COLOR = ['#ffffff', '#bfe8ff', '#ffd84a'];

class Player {
  constructor(data) {
    const d = data || {};
    this.level = d.level || 1;
    this.exp = d.exp || 0;
    /* v14 — 자유 스탯 없음. 예전 세이브는 '이전 수련 기록'으로만 남는다 */
    this.legacy = normalizeLegacy(d.legacy || (d.str !== undefined || d.ap !== undefined ? legacyFromSave(d) : null));
    this.town = normalizeTown(d.town);
    this.meso = d.meso === undefined ? 200 : d.meso;
    this.potions = {
      hp: (d.potions && d.potions.hp) || 5,
      mp: (d.potions && d.potions.mp) || 3,
      hp_big: Math.max(0, Math.floor(Number(d.potions && d.potions.hp_big) || 0))
    };
    this.x = d.x === undefined ? 300 : d.x;
    this.y = d.y === undefined ? 452 : d.y;
    this.mapId = d.mapId || 'town';

    /* 장비: 가방(개수) + 착용 슬롯 */
    this.inv = {};
    if (d.inv && typeof d.inv === 'object') {
      for (const k of Object.keys(d.inv)) {
        if (ITEMS[k] && d.inv[k] > 0) this.inv[k] = Math.floor(d.inv[k]);
      }
    }
    this.equip = { weapon: null, hat: null, ring: null, cape: null };
    if (d.equip && typeof d.equip === 'object') {
      for (const slot of EQUIP_SLOTS) {
        const id = d.equip[slot];
        if (id && ITEMS[id] && ITEMS[id].slot === slot) this.equip[slot] = id;
      }
    }

    /* 3단계: 재료 · 요리 · 버프 */
    this.mats = {};
    if (d.mats && typeof d.mats === 'object' && !Array.isArray(d.mats)) {
      for (const k of Object.keys(d.mats)) {
        const n = Math.floor(Number(d.mats[k]));
        if (MATERIALS[k] && n > 0) this.mats[k] = n;
      }
    }
    this.foods = {};
    if (d.foods && typeof d.foods === 'object' && !Array.isArray(d.foods)) {
      for (const k of Object.keys(d.foods)) {
        const n = Math.floor(Number(d.foods[k]));
        if (FOODS[k] && n > 0) this.foods[k] = n;
      }
    }
    this.buffs = [];
    if (Array.isArray(d.buffs)) {
      for (const b of d.buffs) {
        if (!b || typeof b !== 'object' || !BUFF_KIND[b.kind]) continue;
        const time = Number(b.time) || 0;
        if (time <= 0) continue;
        this.buffs.push({
          kind: b.kind, value: Number(b.value) || 0, time, max: Number(b.max) || time,
          name: b.name || BUFF_KIND[b.kind].name, color: b.color || BUFF_KIND[b.kind].color
        });
      }
    }
    /* v12 — 텃밭 씨앗 · 집(가구·텃밭·트로피) */
    this.seeds = {};
    if (d.seeds && typeof d.seeds === 'object' && !Array.isArray(d.seeds)) {
      for (const k of Object.keys(d.seeds)) {
        const n = Math.floor(Number(d.seeds[k]));
        if (SEEDS[k] && n > 0) this.seeds[k] = n;
      }
    }
    this.home = normalizeHome(d.home);
    /* v13 — 현지 NPC 대화 기록 */
    this.region = normalizeRegion(d.region);

    /* 5단계: 직업 · 장비 강화 · 수집 도감 */
    this.job = (d.job && typeof JOBS !== 'undefined' && JOBS[d.job]) ? d.job : null;
    /* 3-1단계: 2차 전직 — 1차 직업과 짝이 맞을 때만 */
    this.job2 = (this.job && d.job2 && typeof JOBS2 !== 'undefined' && JOBS2[d.job2] && JOBS2[d.job2].base === this.job) ? d.job2 : null;
    /* 3차 전직 — 2차 직업과 짝이 맞을 때만 */
    this.job3 = (this.job2 && d.job3 && typeof JOBS3 !== 'undefined' && JOBS3[d.job3] && JOBS3[d.job3].base === this.job2) ? d.job3 : null;
    this.enh = {};
    if (d.enh && typeof d.enh === 'object' && !Array.isArray(d.enh)) {
      for (const k of Object.keys(d.enh)) {
        const n = Math.floor(Number(d.enh[k]));
        if (ITEMS[k] && n > 0) this.enh[k] = Math.min(ENH_MAX, n);
      }
    }
    this.enhBoost = Math.max(0, Math.min(999, Math.floor(Number(d.enhBoost) || 0)));
    this.codex = (typeof normalizeDex === 'function') ? normalizeDex(d.codex) : defaultDex();
    this.jsCd = [0, 0, 0, 0];
    this.dashT = 0;
    this.dashHits = null;
    this.teleFlash = 0;
    this.castFx = 0;

    this.hp = d.hp === undefined ? this.maxHp : clamp(d.hp, 0, this.maxHp);
    this.mp = d.mp === undefined ? this.maxMp : clamp(d.mp, 0, this.maxMp);
    if (this.hp <= 0) this.hp = this.maxHp;
    this.deaths = d.deaths || 0;

    /* 4단계: 통합 스토리 진행 상태 */
    this.story = (typeof normalizeStory === 'function') ? normalizeStory(d.story) : null;
    this.quests = (typeof normalizeQuestState === 'function') ? normalizeQuestState(d.quests) : { active: [], completed: {} };
    this.petCos = normalizePetCos(d.petCos);
    this.guitarTimer = 0;

    this.vx = 0; this.vy = 0;
    this.facing = 1;
    this.onGround = true;
    this.platform = null;
    this.climbing = null;
    this.walkPhase = 0;
    this.attackTimer = 0;
    this.attackKind = 'basic';
    this.attackStep = 1;
    this.attackCd = 0;
    this.hitDone = false;
    this.comboStep = 0;
    this.comboTimer = 0;
    this.jumps = 0;
    this.invuln = 0;
    this.dropTimer = 0;
    this.downBuffer = 0;
    this.dead = false;
    this.expFlash = 0;
    /* v40 — 회피 대시 · 연속 콤보 */
    this.dodgeT = 0;
    this.dodgeCd = 0;
    this.dodgeDir = 1;
    this.dodgeGhostT = 0;
    this.dodgeGlow = 0;        // 대시 직후 깜빡임 대신 잔광을 남긴다
    this.dodgePerfect = 0;     // 니어미스 강조 연출용
    this.comboCount = 0;
    this.comboHold = 0;
    this.comboTier = 0;
    this.comboPulse = 0;
  }

  /* ---------- v40 — 연속 콤보 보너스 ---------- */
  /** 지금 콤보 단계의 피해 증가(0 / 0.05 / 0.10 / 0.15) */
  get comboDmgBonus() {
    let v = 0;
    for (const t of COMBO_TIERS) if (this.comboCount >= t.at) v = t.dmg;
    return v;
  }
  /** 지금 콤보 단계의 드롭 확률 증가(0 / 0 / 0.10 / 0.20) */
  get comboDropBonus() {
    let v = 0;
    for (const t of COMBO_TIERS) if (this.comboCount >= t.at) v = t.drop;
    return v;
  }
  /** 기본 공격 스킬(A)의 상태이상 — 직업 계열에 따라 다르다 */
  get skillInflict() {
    if (this.job === 'warrior') return { kind: 'stun', dur: 1.2 };
    if (this.job === 'archer') return { kind: 'slow', dur: 2.5 };
    if (this.job === 'mage') return { kind: 'burn', dur: 3.0 };
    return null;
  }
  /** 콤보 적립 — 몬스터를 때릴 때마다 game이 부른다 */
  addCombo(n) {
    const before = this.comboCount;
    this.comboCount += (n || 1);
    this.comboHold = COMBO_HOLD;
    this.comboPulse = 0.16;
    let tier = 0;
    for (let i = 0; i < COMBO_TIERS.length; i++) if (this.comboCount >= COMBO_TIERS[i].at) tier = i + 1;
    const crossed = tier > this.comboTier && tier > 0;
    this.comboTier = tier;
    return { before, crossed, tier };
  }
  /* ---------- v40 — 회피 대시 ---------- */
  get dodgeReady() { return this.dodgeCd <= 0 && !this.dead; }
  dodge(dir, game) {
    if (!this.dodgeReady || this.climbing) return false;
    const d = (dir === -1 || dir === 1) ? dir : (this.facing || 1);
    this.dodgeT = DODGE_TIME;
    this.dodgeCd = DODGE_CD;
    this.dodgeDir = d;
    this.facing = d;
    this.dodgeGhostT = 0;
    this.dodgeGlow = DODGE_INVULN;
    this.invuln = Math.max(this.invuln, DODGE_INVULN);
    this.attackTimer = 0;
    this.hitDone = true;
    if (Sound) Sound.play('dodge');
    if (game) {
      game.addEffect({ type: 'shockRing', x: this.x, y: this.y - 6, life: 0.28, maxLife: 0.28, r: 20, color: '#bff2ff' });
      game.addEffect({ type: 'dodgeFlash', x: this.x, y: this.y - 34, life: 0.26, maxLife: 0.26, facing: d, color: '#d8f6ff' });
      game.addFloat(this.x, this.y - 92, '회피!', '#bff2ff', 13);
      for (let i = 0; i < 4; i++) {
        game.addEffect({
          type: 'spark', x: this.x - d * rand(4, 22), y: this.y - rand(8, 60),
          vx: -d * rand(60, 160), vy: rand(-70, 10),
          life: rand(0.18, 0.32), maxLife: 0.32, color: i % 2 ? '#ffffff' : '#bff2ff', len: 8
        });
      }
    }
    return true;
  }
  /** 대시 중 잔상 스냅샷 — 지금 모습을 한 겹 남긴다 */
  dodgeGhost(game) {
    if (!game) return;
    game.addEffect({
      type: 'dodgeGhost', x: this.x, y: this.y, life: 0.4, maxLife: 0.4,
      facing: this.facing, t: game.time || 0,
      snap: {
        facing: this.facing, job: this.job, equip: this.equip,
        onGround: true, vx: 0, vy: 0, walkPhase: this.walkPhase,
        attackTimer: 0, attackKind: 'basic', attackStep: 1,
        invuln: 0, dead: false, climbing: null,
        enhLevel: () => 0
      }
    });
  }

  get equipAtk() {
    let n = 0;
    for (const slot of EQUIP_SLOTS) {
      const id = this.equip[slot];
      if (id) n += itemAtk(id) + (ENHANCE.bonus(id, this.enhLevel(id)).atk || 0);
    }
    return n;
  }
  get equipHp() {
    let n = 0;
    for (const slot of EQUIP_SLOTS) {
      const id = this.equip[slot];
      if (id) n += itemHp(id) + (ENHANCE.bonus(id, this.enhLevel(id)).hp || 0);
    }
    return n;
  }
  /* ---------- 3-1단계: 장신구 특수 옵션 합계 ---------- */
  /** 착용한 장비의 특수 옵션을 종류별로 더한다 */
  get optTotal() {
    const total = { atk: 0, hp: 0, crit: 0, critDmg: 0, move: 0, cdr: 0, def: 0, killHp: 0, killMp: 0 };
    for (const slot of EQUIP_SLOTS) {
      const id = this.equip[slot];
      const it = id ? ITEMS[id] : null;
      if (!it || !it.opt) continue;
      for (const k of Object.keys(it.opt)) {
        if (k in total) total[k] += Number(it.opt[k]) || 0;
      }
    }
    return total;
  }
  /** 처치 시 회복량 */
  killRecover() {
    const o = this.optTotal;
    /* 인연 — 은동이 1단계: 처치 시 HP +8 */
    const bondHp = (typeof Story !== 'undefined' && Story.bondBonus) ? Story.bondBonus('killHp', this.story) : 0;
    return { hp: o.killHp + bondHp, mp: o.killMp };
  }
  get buffAtk() { let n = 0; for (const b of (this.buffs || [])) if (b.kind === 'atk') n += b.value; return n; }
  get buffHp() { let n = 0; for (const b of (this.buffs || [])) if (b.kind === 'maxhp') n += b.value; return n; }
  get buffCrit() { let n = 0; for (const b of (this.buffs || [])) if (b.kind === 'crit') n += b.value; return n; }
  get buffDef() { let n = 0; for (const b of (this.buffs || [])) if (b.kind === 'def') n += b.value; return n; }
  get buffExp() { let n = 0; for (const b of (this.buffs || [])) if (b.kind === 'exp') n += b.value; return n; }
  get buffDrop() { let n = 0; for (const b of (this.buffs || [])) if (b.kind === 'drop') n += b.value; return n; }
  get buffMove() { let n = 0; for (const b of (this.buffs || [])) if (b.kind === 'move') n += b.value; return n; }
  /** 집에 진열한 보스 트로피의 영구 보너스 */
  get trophyBonus() {
    return (typeof Trophy !== 'undefined') ? Trophy.bonus(this) : { hp: 0, atk: 0, crit: 0, exp: 0 };
  }
  /* ---------- v15 인연(Bond) 보너스 — 단계마다 실제 능력치에 합산 ---------- */
  bondBonus(kind) {
    return (typeof Story !== 'undefined' && Story.bondBonus) ? Story.bondBonus(kind, this.story) : 0;
  }
  get bondHp() { return this.bondBonus('hp'); }
  get bondCrit() { return this.bondBonus('crit'); }
  get bondCritDmg() { return this.bondBonus('critDmg'); }
  get bondHeal() { return this.bondBonus('heal'); }
  get bondShop() { return this.bondBonus('shop'); }
  get bondMp() { return this.bondBonus('mp'); }
  get bondMpRegen() { return this.bondBonus('mpRegen'); }
  get bondMove() { return this.bondBonus('move'); }
  get bondCdr() { return this.bondBonus('cdr'); }
  get bondDef() { return this.bondBonus('def'); }
  get bondSight() { return this.bondBonus('sight'); }
  get bondExp() { return this.bondBonus('exp'); }
  get bondRevive() { return this.bondBonus('revive'); }
  get bondShield() { return this.bondBonus('shield'); }
  get bondExtraMat() { return this.bondBonus('extraMat'); }
  /** 3단계 시그니처 — 소하: 비치명 4연타 뒤 다음 타격 확정 치명 */
  rollCrit() {
    if (!this.bondBonus('critGuarantee')) return Math.random() < this.critChance;
    if ((this.critGuaranteed || 0) > 0) {
      this.critGuaranteed = 0; this.critStreak = 0;
      return true;
    }
    const crit = Math.random() < this.critChance;
    if (crit) this.critStreak = 0;
    else {
      this.critStreak = (this.critStreak || 0) + 1;
      if (this.critStreak >= 4) { this.critGuaranteed = 1; this.critStreak = 0; }
    }
    return crit;
  }
  /* ---------- v14 내실 중심 성장 ---------- */
  get baseAtk() { return baseAtkFor(this.level); }
  get baseHp() { return baseHpFor(this.level); }
  get townLv() { return normalizeTown(this.town).lv; }
  /** 모닥불(마을 업그레이드) 영구 보너스 */
  get townBonus() {
    const up = TOWN_UPGRADES[this.townLv] || TOWN_UPGRADES[1];
    return up.bonus || { atk: 0, hp: 0 };
  }
  /** 예전 세이브의 스탯 투자분을 환산한 '이전 수련 기록' */
  get legacyAtk() { return this.legacy ? this.legacy.atk : 0; }
  get legacyHp() { return this.legacy ? this.legacy.hp : 0; }
  /**
   * 스펙 내역 — 어떤 내실이 공격력·최대HP에 얼마나 보태는지 한눈에.
   * rows의 합이 곧 p.atk · p.maxHp 와 같도록 유지할 것 (테스트로 검증).
   */
  statBreakdown() {
    const townUp = TOWN_UPGRADES[this.townLv] || TOWN_UPGRADES[1];
    const buffTime = (this.buffs || []).reduce((n, b) => Math.max(n, Math.round(b.time || 0)), 0);
    const rows = [
      { key: 'base', label: `기본 (Lv.${this.level})`, atk: this.baseAtk, hp: this.baseHp, hint: '레벨업 기본 성장' },
      { key: 'equip', label: '장비 · 강화', atk: this.equipAtk, hp: this.equipHp, hint: '무기 +1~+7 강화 포함' },
      { key: 'opt', label: '장신구 · 세트', atk: this.optTotal.atk + this.setStat('atk'), hp: this.optTotal.hp + this.setStat('hp'), hint: '특수 옵션 · 세트 효과' },
      { key: 'dex', label: '도감', atk: this.dexAtk, hp: this.dexHp, hint: `${this.dexTotal()}종 수집` },
      { key: 'trophy', label: '보스 트로피', atk: this.trophyBonus.atk, hp: this.trophyBonus.hp, hint: '집에 전시한 트로피' },
      { key: 'town', label: '모닥불', atk: this.townBonus.atk, hp: this.townBonus.hp, hint: townUp.name },
      { key: 'bond', label: '인연', atk: 0, hp: this.bondHp, hint: 'NPC 인연 (N)' },
      { key: 'buff', label: '요리 · 버프', atk: this.buffAtk, hp: this.buffHp, hint: buffTime > 0 ? `${buffTime}초 남음` : '지금은 없음' },
      { key: 'job', label: '직업', atk: this.jobAtk + this.job2Atk + this.job3Atk, hp: this.jobHp + this.job2Hp + this.job3Hp, hint: this.jobName },
      { key: 'legacy', label: '이전 수련 기록', atk: this.legacyAtk, hp: this.legacyHp, hint: this.legacy && this.legacy.points ? `${this.legacy.points}점 환산` : '없음' }
    ];
    const atk = rows.reduce((n, r) => n + r.atk, 0);
    const hp = rows.reduce((n, r) => n + r.hp, 0);
    return { rows, atk, hp };
  }
  /* ---------- 5단계: 직업 / 강화 / 도감 ---------- */
  get jobData() { return (this.job && typeof JOBS !== 'undefined') ? JOBS[this.job] : null; }
  get job2Data() { return (this.job2 && typeof JOBS2 !== 'undefined') ? JOBS2[this.job2] : null; }
  get job3Data() { return (this.job3 && typeof JOBS3 !== 'undefined') ? JOBS3[this.job3] : null; }
  get jobName() {
    const j3 = this.job3Data; if (j3) return j3.name;
    const j2 = this.job2Data; if (j2) return j2.name;
    const j = this.jobData; return j ? j.name : '초보자';
  }
  get jobColor() {
    const j3 = this.job3Data; if (j3) return j3.color;
    const j2 = this.job2Data; if (j2) return j2.color;
    const j = this.jobData; return j ? j.color : '#d8b87c';
  }
  get jobTag() {
    const j3 = this.job3Data; if (j3) return j3.tag;
    const j2 = this.job2Data; if (j2) return j2.tag;
    const j = this.jobData; return j ? j.tag : (typeof GAME_TITLE !== 'undefined' ? GAME_TITLE : '한 박 너머');
  }
  /** 지금 쓸 수 있는 스킬 (1차 2개 + 2차 1개) — HUD 슬롯 R·T·Y */
  get skillList() {
    const base = this.jobData ? this.jobData.skills.slice() : [];
    const j2 = this.job2Data;
    return j2 ? base.concat([j2.skill]) : base;
  }
  /** 3차 궁극기 — HUD 슬롯 U (3차 전직 전에는 null) */
  get ultimateSkill() { const j3 = this.job3Data; return j3 ? j3.ultimate : null; }
  /* ---------- 3차 전직 패시브 ---------- */
  get job3Passive() { const j3 = this.job3Data; return (j3 && j3.passive) ? j3.passive : {}; }
  get job3Atk() { return this.job3Passive.atk || 0; }
  get job3Hp() { return this.job3Passive.hp || 0; }
  get job3Crit() { return this.job3Passive.crit || 0; }
  get job3Def() { return this.job3Passive.def || 0; }
  get job3Cdr() { return this.job3Passive.cdr || 0; }
  get job3MpRegen() { return this.job3Passive.mpRegen || 0; }
  get job3Move() { return this.job3Passive.move || 0; }
  get attackStyle() { return this.job === 'archer' ? 'bow' : this.job === 'mage' ? 'staff' : 'sword'; }
  get jobAtk() { const j = this.jobData; return j ? (j.bonus.atk || 0) : 0; }
  get jobHp() { const j = this.jobData; return j ? (j.bonus.hp || 0) : 0; }
  get jobMp() { const j = this.jobData; return j ? (j.bonus.mp || 0) : 0; }
  get jobCrit() { const j = this.jobData; return j ? (j.bonus.crit || 0) : 0; }
  /* 2차 전직 패시브 */
  get job2Passive() { const j2 = this.job2Data; return (j2 && j2.passive) ? j2.passive : {}; }
  get job2Atk() { return this.job2Passive.atk || 0; }
  get job2Hp() { return this.job2Passive.hp || 0; }
  get job2Crit() { return this.job2Passive.crit || 0; }
  get job2Def() { return this.job2Passive.def || 0; }
  get job2Cdr() { return this.job2Passive.cdr || 0; }
  get job2MpRegen() { return this.job2Passive.mpRegen || 0; }
  /** 장비 중인 세트 피스 */
  get setPieces() {
    const ids = [];
    for (const slot of EQUIP_SLOTS) {
      const it = ITEMS[this.equip[slot]];
      if (it && it.set) ids.push(this.equip[slot]);
    }
    return ids;
  }
  /** 지금 켜진 세트 효과 목록 */
  get setActive() { return (typeof setBonusesFor === 'function') ? setBonusesFor(this.setPieces) : []; }
  /** 세트 효과 합산 (atk · hp · crit · cdr · def · move) */
  setStat(kind) {
    let n = 0;
    for (const b of this.setActive) n += Number(b[kind]) || 0;
    return n;
  }
  setCount(setId) {
    const set = (typeof ITEM_SETS !== 'undefined') ? ITEM_SETS[setId] : null;
    if (!set) return 0;
    return this.setPieces.filter(id => set.pieces.includes(id)).length;
  }
  /** 이동속도 배율 (장신구 + 2·3차 패시브 + 세트) */
  get moveSpeed() { return MOVE_SPEED * (1 + this.optTotal.move + this.buffMove + (this.job2Passive.move || 0) + this.job3Move + this.setStat('move') + this.bondMove); }
  /** 스킬 쿨타임 배율 (1 = 그대로) */
  get cdrMult() { return clamp(1 - (this.optTotal.cdr + this.job2Cdr + this.job3Cdr + this.setStat('cdr') + this.bondCdr), 0.4, 1); }
  /** 크리티컬 피해 배율 */
  get critDmgMult() { return 1.7 + this.optTotal.critDmg + this.bondCritDmg; }
  /** 1초당 MP 자연 회복 */
  get mpRegen() { return 0.5 + this.job2MpRegen + this.job3MpRegen + this.bondMpRegen; }
  /** 받는 피해 감소율 (버프 · 2·3차 패시브 · 장신구 · 세트) */
  get damageReduction() { return clamp(this.buffDef + this.job2Def + this.job3Def + this.optTotal.def + this.setStat('def') + this.bondDef, 0, 0.65); }
  enhLevel(id) { return (id && this.enh[id]) || 0; }
  /** 도감 달성 보상 합산 */
  dexBonus(kind) {
    let n = 0;
    if (typeof DEX_REWARDS === 'undefined') return 0;
    for (const r of DEX_REWARDS) {
      if (this.dexCount(r.cat) >= r.need) n += (r.bonus[kind] || 0);
    }
    return n;
  }
  dexCount(cat) {
    const m = this.codex && this.codex[cat];
    return m ? Object.keys(m).filter(k => m[k] > 0).length : 0;
  }
  dexTotal() {
    return (typeof DEX_CATS !== 'undefined' ? DEX_CATS : Object.keys(this.codex || {}))
      .reduce((n, c) => n + this.dexCount(c), 0);
  }
  dexBonusTotal() {
    const parts = [];
    const a = this.dexBonus('atk');
    const h = this.dexBonus('hp');
    const c = this.dexBonus('crit');
    if (a) parts.push(`공격력 +${a}`);
    if (h) parts.push(`최대HP +${h}`);
    if (c) parts.push(`크리티컬 +${Math.round(c * 100)}%p`);
    return parts.join(' · ');
  }
  get dexAtk() { return this.dexBonus('atk'); }
  get dexHp() { return this.dexBonus('hp'); }
  get dexCrit() { return this.dexBonus('crit'); }
  get maxHp() { return this.baseHp + this.jobHp + this.job2Hp + this.job3Hp + this.setStat('hp') + this.dexHp + this.equipHp + this.buffHp + this.optTotal.hp + this.trophyBonus.hp + this.townBonus.hp + this.legacyHp + this.bondHp; }
  get maxMp() { return 30 + (this.level - 1) * 6 + this.jobMp + this.bondMp; }
  get atk() { return this.baseAtk + this.jobAtk + this.job2Atk + this.job3Atk + this.setStat('atk') + this.dexAtk + this.equipAtk + this.buffAtk + this.optTotal.atk + this.trophyBonus.atk + this.townBonus.atk + this.legacyAtk; }
  get critChance() { return clamp(0.12 + this.buffCrit + this.jobCrit + this.job2Crit + this.job3Crit + this.setStat('crit') + this.dexCrit + this.optTotal.crit + this.trophyBonus.crit + this.bondCrit, 0, 0.85); }
  get expNeed() { return expNeedFor(this.level); }

  /** 강화 단계별 누적 추가 능력치 */
  enhBonusOf(id) { return ENHANCE.bonus(id, this.enhLevel(id)); }
  /** 다음 강화 도전 비용 (최고 강화도면 null) */
  enhCostOf(id) {
    const lv = this.enhLevel(id);
    if (lv >= ENH_MAX) return null;
    return ENHANCE.steps[lv];
  }
  /** 직업 변경 — 1차 직업이 바뀌면 2차 전직은 해제한다 */
  setJob(jobId) {
    if (!JOBS[jobId]) return false;
    const before = this.maxHp;
    const baseChanged = this.job !== jobId;
    this.job = jobId;
    if (baseChanged) { this.job2 = null; this.job3 = null; }
    this.jsCd = [0, 0, 0, 0];
    if (this.maxHp > before) this.hp += this.maxHp - before;   // 늘어난 최대HP만큼 회복
    this.hp = Math.min(this.hp, this.maxHp);
    return true;
  }

  /** 2차 전직 — 1차 직업의 다음 단계만, Lv.15 이상 */
  setJob2(job2Id) {
    const j2 = (typeof JOBS2 !== 'undefined') ? JOBS2[job2Id] : null;
    if (!j2 || !this.job || j2.base !== this.job) return false;
    const before = this.maxHp;
    if (this.job2 !== job2Id) this.job3 = null;
    this.job2 = job2Id;
    this.jsCd = [0, 0, 0, 0];
    if (this.maxHp > before) this.hp += this.maxHp - before;
    this.hp = Math.min(this.hp, this.maxHp);
    return true;
  }

  /** 3차 전직 — 2차 직업의 다음 단계만, Lv.25 이상 */
  setJob3(job3Id) {
    const j3 = (typeof JOBS3 !== 'undefined') ? JOBS3[job3Id] : null;
    if (!j3 || !this.job2 || j3.base !== this.job2) return false;
    const before = this.maxHp;
    this.job3 = job3Id;
    this.jsCd = [0, 0, 0, 0];
    if (this.maxHp > before) this.hp += this.maxHp - before;
    this.hp = Math.min(this.hp, this.maxHp);
    return true;
  }

  /* ---------- 장비 ---------- */
  itemCount(id) { return this.inv[id] || 0; }

  canEquip(id) {
    const it = ITEMS[id];
    return !!it && (!it.job || it.job === this.job);
  }

  addItem(id, n) {
    if (!ITEMS[id]) return;
    this.inv[id] = (this.inv[id] || 0) + (n || 1);
  }

  /** 장착/해제 토글. 반환: 'equip' | 'unequip' | null */
  toggleEquip(id) {
    const it = ITEMS[id];
    if (!it || !this.itemCount(id)) return null;
    const slot = it.slot;
    if (this.equip[slot] === id) {
      this.equip[slot] = null;
      this.hp = Math.min(this.hp, this.maxHp);
      return 'unequip';
    }
    if (!this.canEquip(id)) return null;
    this.equip[slot] = id;
    return 'equip';
  }

  /* ---------- 재료 / 요리 ---------- */
  matCount(id) { return this.mats[id] || 0; }
  foodCount(id) { return this.foods[id] || 0; }

  addMat(id, n) {
    if (!MATERIALS[id]) return;
    this.mats[id] = (this.mats[id] || 0) + (n || 1);
  }

  addFood(id, n) {
    if (!FOODS[id]) return;
    this.foods[id] = (this.foods[id] || 0) + (n || 1);
  }

  /** 버프 적용: 같은 종류는 더 강한 값/긴 시간으로 갱신 */
  applyBuff(b, food) {
    if (!b || !BUFF_KIND[b.kind]) return;
    const cur = this.buffs.find(x => x.kind === b.kind);
    const time = Number(b.time) || 0;
    if (cur) {
      cur.value = Math.max(cur.value, b.value);
      cur.time = Math.max(cur.time, time);
      cur.max = Math.max(cur.max, time);
      cur.name = food ? food.name : (b.name || cur.name);
      cur.color = food ? food.color : (b.color || cur.color);
    } else {
      this.buffs.push({
        kind: b.kind, value: b.value, time, max: time,
        name: food ? food.name : (b.name || BUFF_KIND[b.kind].name),
        color: food ? food.color : (b.color || BUFF_KIND[b.kind].color)
      });
    }
  }

  tickBuffs(dt) {
    if (!this.buffs || !this.buffs.length) return false;
    let expired = false;
    for (const b of this.buffs) {
      b.time = Math.max(0, b.time - dt);
      if (b.time === 0) expired = true;
    }
    if (expired) {
      this.buffs = this.buffs.filter(b => b.time > 0);
      this.hp = Math.min(this.hp, this.maxHp);
      this.mp = Math.min(this.mp, this.maxMp);
      return true;
    }
    return false;
  }

  buffLine() {
    const parts = [];
    for (const b of this.buffs) {
      if (b.kind === 'def') parts.push(`받는 피해 -${Math.round(b.value * 100)}%`);
      else if (b.kind === 'crit') parts.push(`크리티컬 +${Math.round(b.value * 100)}%p`);
      else parts.push(`${BUFF_KIND[b.kind].name} +${Math.round(b.value)}`);
    }
    return parts.join(' · ');
  }

  /** 요리 섭취: 회복 + 버프. 반환 true면 성공 */
  eatFood(id, game) {
    const f = FOODS[id];
    if (!f) return false;
    if (!this.foods[id]) {
      game.toast('요리가 없어요', '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    this.foods[id]--;
    if (this.foods[id] <= 0) delete this.foods[id];
    if (f.heal) {
      if (f.heal.hp) {
        const before = this.hp;
        this.hp = Math.min(this.maxHp, this.hp + f.heal.hp);
        game.addFloat(this.x, this.y - 82, `+${Math.round(this.hp - before)} HP`, '#7ef29a', 14);
      }
      if (f.heal.mp) {
        const before = this.mp;
        this.mp = Math.min(this.maxMp, this.mp + f.heal.mp);
        game.addFloat(this.x, this.y - 66, `+${Math.round(this.mp - before)} MP`, '#8fc4ff', 13);
      }
    }
    for (const b of (f.buffs || [])) this.applyBuff(b, f);
    Sound.play('eat');
    game.addSparkle(this.x, this.y - 46, f.color, 16);
    game.toast(`${f.name} 섭취 · ${this.buffLine()}`, f.color);
    return true;
  }

  update(dt, game) {
    this.tickBuffs(dt);
    const map = MAPS[this.mapId];
    this.attackCd = Math.max(0, this.attackCd - dt);
    this.attackTimer = Math.max(0, this.attackTimer - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.teleFlash = Math.max(0, this.teleFlash - dt);
    this.castFx = Math.max(0, this.castFx - dt);
    this.dropTimer = Math.max(0, this.dropTimer - dt);
    this.guitarTimer = Math.max(0, this.guitarTimer - dt);
    this.downBuffer = Math.max(0, this.downBuffer - dt);
    if (Input.pressed('down')) this.downBuffer = 0.24;
    this.expFlash = Math.max(0, this.expFlash - dt);
    /* v40 — 회버 대시 쿨타임 · 콤보 유지 시간 */
    this.dodgeCd = Math.max(0, this.dodgeCd - dt);
    this.dodgeGlow = Math.max(0, this.dodgeGlow - dt);
    this.comboPulse = Math.max(0, this.comboPulse - dt);
    if (this.comboHold > 0) {
      this.comboHold = Math.max(0, this.comboHold - dt);
      if (this.comboHold === 0) { this.comboCount = 0; this.comboTier = 0; }
    }
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) this.comboStep = 0;
    }

    if (this.dead) { this.vx = 0; return; }

    const left = Input.is('left'), right = Input.is('right');
    const up = Input.is('up'), down = Input.is('down');

    /* ---------- 사다리 ---------- */
    if (!this.climbing) {
      const lad = map.ladders.find(l =>
        Math.abs(this.x - l.x) < 16 && this.y >= l.top - 4 && this.y <= l.bottom + 4);
      if (lad) {
        const wantsUp = (up || Input.pressed('up')) && this.y > lad.top + 4;
        const wantsDown = (down || Input.pressed('down')) && this.y < lad.bottom - 2;
        if (wantsUp || wantsDown) {
          this.climbing = lad;
          this.onGround = false;
          this.vy = 0; this.vx = 0;
          this.x = lad.x;
          this.jumps = 0;
          /* v37 — ↑/↓를 짧게 눌러도 사다리에 매달린 채로 남도록
             양 끝에서 2px 안쪽으로 붙이고 잠깐 유예한다.
             (한 프레임 만에 바닥/꼭대기 판정으로 떨어지던 문제) */
          this.y = Math.max(lad.top + 2, Math.min(this.y, lad.bottom - 2));
          this.climbGrace = 0.22;
        }
      }
    }

    if (this.climbing) {
      const lad = this.climbing;
      this.vx = 0;
      this.x = lad.x;
      let climbSpeed = 0;
      if (up) climbSpeed = -132;
      if (down) climbSpeed = 132;
      this.y += climbSpeed * dt;
      this.walkPhase += Math.abs(climbSpeed) * dt * 0.08;
      this.climbGrace = Math.max(0, (this.climbGrace || 0) - dt);
      if (this.climbGrace > 0) {
        /* 매달린 직후에는 위/아래 끝 판정을 잠시 미룬다 */
      } else if (this.y <= lad.top) {
        this.y = lad.top;
        this.climbing = null;
        this.onGround = true;
        this.platform = map.platforms.find(p => Math.abs(p.y - lad.top) < 3 && this.x > p.x && this.x < p.x + p.w) || null;
        this.jumps = 0;
      } else if (this.y >= lad.bottom) {
        this.y = lad.bottom;
        this.climbing = null;
        this.onGround = true;
        this.jumps = 0;
      }
      if (Input.pressed('jump')) {
        this.climbing = null;
        this.vy = JUMP_V * 0.82;
        this.onGround = false;
        this.jumps = 1;
        Sound.play('jump');
      }
      this.facing = left ? -1 : right ? 1 : this.facing;
      return;
    }

    /* ---------- 좌우 이동 (돌진 중에는 고정 속도) ---------- */
    const dir = (right ? 1 : 0) - (left ? 1 : 0);

    /* ---------- v40 — 회버 대시 (D · ←← / →→) ---------- */
    const tapLeft = Input.doubleTap('left');
    const tapRight = Input.doubleTap('right');
    if ((Input.pressed('dodge') || tapLeft || tapRight) && this.dodgeReady) {
      this.dodge(tapLeft ? -1 : tapRight ? 1 : (dir || this.facing), game);
    }

    if (this.dodgeT > 0) {
      this.dodgeT = Math.max(0, this.dodgeT - dt);
      this.vx = this.dodgeDir * DODGE_SPEED;
      if (this.dodgeT === 0) this.vx *= 0.35;
      /* 라테일풍 잔상 3~4겹 */
      this.dodgeGhostT -= dt;
      if (this.dodgeGhostT <= 0) {
        this.dodgeGhostT = DODGE_GHOST_GAP;
        this.dodgeGhost(game);
      }
    } else if (this.dashT > 0) {
      this.dashT = Math.max(0, this.dashT - dt);
      this.vx = this.facing * 640;
      if (this.dashT === 0) this.vx *= 0.4;
    } else if (dir !== 0) {
      this.vx = approach(this.vx, dir * this.moveSpeed, ACCEL * dt);
      this.facing = dir;
    } else {
      this.vx = approach(this.vx, 0, FRICTION * dt);
    }
    if (Math.abs(this.vx) > 4) this.walkPhase += Math.abs(this.vx) * dt * 0.035;

    /* ---------- 점프 / 2단 점프 ---------- */
    if (Input.pressed('jump')) {
      if (this.onGround) {
        if ((down || this.downBuffer > 0) && this.platform && !this.platform.ground) {
          this.dropTimer = 0.22;
          this.downBuffer = 0;
          this.onGround = false;
          this.vy = 80;
          this.y += 4;
          this.jumps = 1;
          Sound.play('jump');
        } else {
          this.vy = JUMP_V;
          this.onGround = false;
          this.platform = null;
          this.jumps = 1;
          Sound.play('jump');
          game.addDust(this.x, this.y, 5);
        }
      } else if (this.jumps < 2) {
        /* 공중에서 한 번 더 — 바람/구름 도트 파티클과 함께 전방 상향 */
        this.jumps = 2;
        this.vy = JUMP2_V;
        if (dir !== 0) this.vx = clamp(this.vx + dir * 120, -this.moveSpeed * 1.4, this.moveSpeed * 1.4);
        Sound.play('jump2');
        game.addJumpCloud(this.x, this.y - 24, dir || this.facing);
      }
    }

    /* ---------- 물리 ---------- */
    if (!this.onGround) this.vy = Math.min(this.vy + GRAV * dt, MAX_FALL);
    else this.vy = 0;

    const prevY = this.y;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // 지지대 확인
    if (this.onGround) {
      const support = map.platforms.find(p =>
        Math.abs(p.y - this.y) < 2 && this.x + 13 > p.x + 1 && this.x - 13 < p.x + p.w - 1);
      if (!support) {
        this.onGround = false;
        this.platform = null;
        if (this.jumps === 0) this.jumps = 1;   // 발판에서 걸어 떨어져도 공중 점프 1회는 남김
      }
      else this.platform = support;
    }

    // 착지
    if (!this.onGround && this.vy >= 0) {
      let landed = null;
      for (const p of map.platforms) {
        if (this.dropTimer > 0 && !p.ground) continue;
        if (prevY <= p.y + 1 && this.y >= p.y && this.x + 12 > p.x && this.x - 12 < p.x + p.w) {
          if (!landed || p.y < landed.y) landed = p;
        }
      }
      if (landed) {
        this.y = landed.y;
        this.vy = 0;
        this.onGround = true;
        this.platform = landed;
        this.jumps = 0;
        game.addDust(this.x, this.y, 4);
        Sound.play('land');
      }
    }

    this.x = clamp(this.x, 18, map.width - 18);
    if (this.y > VIEW_BOTTOM + 80) { this.y = map.groundY; this.vy = 0; }

    /* ---------- 공격 ---------- */
    if (Input.pressed('attack')) this.attack('basic', game);
    if (Input.pressed('skill')) this.attack('skill', game);
    if (this.attackTimer > 0 && !this.hitDone) {
      const dur = this.attackKind === 'skill' ? 0.34 : (this.attackStep === 3 ? 0.30 : 0.24);
      if (1 - this.attackTimer / dur > 0.3) {
        this.hitDone = true;
        this.strike(game);
      }
    }

    /* ---------- 포션 ---------- */
    if (Input.pressed('hp')) game.usePotion('hp');
    if (Input.pressed('mp')) game.usePotion('mp');

    /* ---------- 포탈 ---------- */
    if (up || Input.pressed('up')) {
      const pt = map.portals.find(p =>
        this.x > p.x - 12 && this.x < p.x + p.w + 12 &&
        this.y > p.y - 6 && this.y < p.y + p.h + 12);
      if (pt && !game.transition) game.enterPortal(pt);
    }
  }

  attack(kind, game) {
    if (this.attackCd > 0 || this.dead) return;
    if (kind === 'skill') {
      if (this.mp < 15) {
        game.toast('MP가 부족해요', '#8fc4ff');
        Sound.play('deny');
        return;
      }
      this.mp -= 15;
      this.attackTimer = 0.34;
      this.attackCd = 0.78;
      this.attackKind = 'skill';
      this.attackStep = 0;
      this.comboStep = 0;
      this.comboTimer = 0;
      Sound.play('skill');
      game.shake(4);
    } else {
      /* 3연타 콤보: 유효 시간(0.4초) 안에 다시 누르면 다음 타격 */
      if (this.comboTimer > 0 && this.comboStep >= 1 && this.comboStep < 3) this.comboStep++;
      else this.comboStep = 1;
      this.comboTimer = COMBO_WINDOW;
      const step = this.comboStep;
      this.attackKind = 'basic';
      this.attackStep = step;
      this.attackTimer = step === 3 ? 0.30 : 0.24;
      this.attackCd = step === 3 ? 0.40 : 0.26;
      /* 원거리 직업은 발사음(bow·magic)이 strike에서 나므로 근접 스윙음은 검일 때만 */
      const meleeSwing = this.attackStyle === 'sword';
      if (step === 3) {
        if (meleeSwing) Sound.play('combo3');
        game.shake(3.5);
        game.addFloat(this.x, this.y - 96, '3연타!', '#ffd84a', 16);
      } else {
        if (meleeSwing) Sound.play('swing');
        if (step === 2) game.addSparkle(this.x + this.facing * 40, this.y - 44, '#cfeaff', 4);
      }
    }
    this.hitDone = false;
  }

  strike(game) {
    const step = this.attackStep || 1;
    if (this.attackKind === 'basic' && this.attackStyle === 'bow') {
      game.shots.push({
        kind: 'arrow', attackKind: 'basic', x: this.x + this.facing * 22, y: this.y - 40,
        vx: this.facing * 860, vy: 0, life: 0.55, pierce: 0, hits: new Set(), facing: this.facing,
        step, dmg: this.atk * COMBO_MULT[step - 1] * 0.9, critChance: this.critChance, critMult: this.critDmgMult, big: step === 3, attr: 'arrow'
      });
      Sound.play('bow');
      return;
    }
    if (this.attackKind === 'basic' && this.attackStyle === 'staff') {
      game.shots.push({
        kind: 'bolt', attackKind: 'basic', x: this.x + this.facing * 24, y: this.y - 44,
        vx: this.facing * 620, vy: 0, life: 0.85, hits: new Set(), facing: this.facing,
        step, dmg: this.atk * COMBO_MULT[step - 1] * 1.05, critChance: this.critChance, critMult: this.critDmgMult, big: step === 3, attr: 'magic'
      });
      Sound.play('magic');
      return;
    }
    const range = this.attackKind === 'skill' ? 132 : (step === 3 ? 114 : 94);
    const box = {
      x: this.facing > 0 ? this.x + 2 : this.x - range,
      y: this.y - 74,
      w: range,
      h: 70
    };
    let hitAny = false;
    let critAny = false;
    for (const m of game.monsters) {
      if (m.state === 'dead') continue;
      const mb = { x: m.x - m.w / 2, y: m.y - m.h, w: m.w, h: m.h };
      if (rectOverlap(box, mb)) {
        const mult = this.attackKind === 'skill' ? 2.1 : COMBO_MULT[step - 1];
        const base = this.atk * mult;
        const crit = this.rollCrit();
        let dmg = base * rand(0.88, 1.12) * (crit ? this.critDmgMult : 1);
        dmg = Math.max(1, Math.round(dmg));
        m.takeDamage(dmg, this.x, this.attackKind, crit, game, {
          knock: step === 3 ? 2.2 : step === 2 ? 1.25 : 1,
          step,
          /* v40 — 직업 스킬(A)은 상태이상을 남긴다 */
          inflict: this.attackKind === 'skill' ? this.skillInflict : null
        });
        hitAny = true;
        if (crit) critAny = true;
      }
    }
    if (hitAny) {
      /* 3연타 막타·직업 스킬·크리티컬 = 35~45ms 정지 프레임 */
      const heavy = this.attackKind === 'skill' || step === 3;
      const ms = critAny ? 45 : heavy ? 40 : 28;
      const amp = critAny ? 7 : heavy ? 6 : 2.6;
      game.hitStopFx(ms, amp, critAny);
    }
    if (critAny) {
      const fx = this.x + this.facing * (range * 0.62);
      game.addEffect({ type: 'impact', x: fx, y: this.y - 46, life: 0.42, maxLife: 0.42, color: '#fff2b0' });
    }
    // 이펙트
    const cx = this.x + this.facing * (range * 0.55);
    game.addSlashSpark(cx, this.y - 40, this.attackKind, step);
    if (this.attackKind === 'skill') {
      game.addEffect({ type: 'wave', x: this.x + this.facing * 62, y: this.y - 40, life: 0.42, maxLife: 0.42, facing: this.facing });
      game.addEffect({ type: 'ring', x: this.x + this.facing * 46, y: this.y - 4, life: 0.42, maxLife: 0.42 });
    }
    if (step === 3) {
      game.addHitSpark(cx, this.y - 44, true);
      for (let i = 0; i < 3; i++) {
        game.addEffect({
          type: 'slash', x: cx + rand(-10, 10), y: this.y - 44 + rand(-16, 16),
          life: 0.24, maxLife: 0.24, facing: this.facing, big: true, step: 3
        });
      }
    }
  }

  takeDamage(dmg, fromX, game) {
    if (this.invuln > 0 || this.dead) return;
    dmg = Math.max(1, Math.round(dmg * (1 - this.damageReduction)));
    /* 3단계 — 단비: HP 30% 미만이 되는 순간 12% 보호막 (도전당 1회) */
    const shieldRate = this.bondShield;
    if (shieldRate > 0 && !this.bondShieldUsed && this.hp > this.maxHp * 0.3 && this.hp - dmg <= this.maxHp * 0.3) {
      const sh = Math.max(1, Math.round(this.maxHp * shieldRate));
      dmg = Math.max(1, dmg - sh);
      this.bondShieldUsed = true;
      if (game) {
        game.addFloat(this.x, this.y - 92, `보호막 -${sh}`, '#a8e0a0', 15);
        game.addEffect({ type: 'shockRing', x: this.x, y: this.y - 34, life: 0.6, maxLife: 0.6, r: 54, color: '#a8e0a0' });
      }
    }
    this.hp -= dmg;
    this.invuln = 1.15;
    const dir = fromX < this.x ? 1 : -1;
    this.vx = dir * 190;
    this.vy = -260;
    this.onGround = false;
    this.jumps = 1;
    game.addDamage(this.x, this.y - 70, dmg, false, '#ff5a5a');
    game.shake(7);
    game.flashRed = 0.22;
    Sound.play('hurt');
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      Sound.play('die');
      game.onPlayerDeath();
    }
  }

  gainExp(n, game) {
    const mult = 1 + this.buffExp + this.trophyBonus.exp + this.bondExp;
    this.exp += n * mult;
    this.expFlash = 0.5;
    let leveled = false;
    while (this.exp >= this.expNeed) {
      this.exp -= this.expNeed;
      this.level++;
      leveled = true;
    }
    if (leveled) {
      this.hp = this.maxHp;
      this.mp = this.maxMp;
      game.onLevelUp();
    }
  }

  usePotion(kind, game) {
    if (!['hp', 'mp', 'hp_big'].includes(kind)) return false;
    if ((Number(this.potions[kind]) || 0) <= 0) {
      game.toast(kind === 'mp' ? 'MP 포션이 없어요' : kind === 'hp_big' ? '고급 회복약이 없어요' : 'HP 포션이 없어요', '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    if ((kind === 'hp' || kind === 'hp_big') && this.hp >= this.maxHp) {
      game.toast('이미 HP가 가득해요', '#ffd0d0');
      return false;
    }
    if (kind === 'mp' && this.mp >= this.maxMp) {
      game.toast('이미 MP가 가득해요', '#cfe2ff');
      return false;
    }
    this.potions[kind]--;
    if (kind === 'hp' || kind === 'hp_big') {
      const amount = Math.round((kind === 'hp_big' ? 120 : 45) * (1 + (this.bondHeal || 0)));
      this.hp = Math.min(this.maxHp, this.hp + amount);
      game.addFloat(this.x, this.y - 76, `+${amount} HP`, '#7ef29a', 15);
    } else {
      this.mp = Math.min(this.maxMp, this.mp + 22);
      game.addFloat(this.x, this.y - 76, '+22 MP', '#8fc4ff', 15);
    }
    Sound.play('potion');
    game.addSparkle(this.x, this.y - 34, kind === 'mp' ? '#8fc4ff' : '#8ef2a4');
    return true;
  }

  toSave() {
    const buffs = (this.buffs || []).map(b => ({
      kind: b.kind, value: b.value, time: Math.round(b.time * 10) / 10, max: b.max, name: b.name, color: b.color
    }));
    return {
      v: (typeof Save !== 'undefined' ? Save.VERSION : 10), level: this.level, exp: this.exp,
      legacy: this.legacy, meso: this.meso, potions: this.potions,
      inv: this.inv, equip: this.equip, mats: this.mats, foods: this.foods, buffs,
      seeds: this.seeds, home: normalizeHome(this.home), region: normalizeRegion(this.region),
      story: this.story, quests: this.quests,
      job: this.job, job2: this.job2, job3: this.job3, enh: this.enh, enhBoost: this.enhBoost, codex: this.codex,
      town: normalizeTown(this.town), petCos: normalizePetCos(this.petCos),
      hp: Math.round(this.hp), mp: Math.round(this.mp),
      mapId: this.mapId, x: Math.round(this.x), y: Math.round(this.y),
      deaths: this.deaths, muted: Sound.muted,
      bgmMuted: (typeof BGM !== 'undefined') ? !!BGM.muted : false
    };
  }
}

let MONSTER_UID = 1;

class Monster {
  constructor(type, x, y, opts) {
    const cfg = MONSTER_TYPES[type];
    opts = opts || {};
    this.id = MONSTER_UID++;
    this.sid = null;      // 3-2단계: 같은 방 사람끼리 같은 몬스터를 가리키는 id
    this.netRemote = false; // 남이 시뮬레이션하는 몬스터(스냅샷을 그림)
    this.type = type;
    this.cfg = cfg;
    this.name = cfg.name;
    this.isBoss = !!cfg.boss;
    /* ---------- v40 — 필드 엘리트 ----------
       스폰할 때 opts.rollElite === true 면 11% 확률로 추첨하고,
       opts.elite 로 직접 지정할 수도 있다. (기본값은 일반 — 테스트·소환 몬스터가 흔들리지 않도록) */
    const roll = opts.rollElite === true && opts.elite === undefined && !cfg.boss;
    this.elite = (!cfg.boss) && (opts.elite === true || (roll && Math.random() < MONSTER_ELITE.chance));
    const eMul = this.elite ? 1 : 0;
    if (this.elite) this.name = '[엘리트] ' + cfg.name;
    this.x = x; this.y = y;
    this.homeX = x;
    this.w = Math.round(cfg.w * (1 + (MONSTER_ELITE.scale - 1) * eMul));
    this.h = Math.round(cfg.h * (1 + (MONSTER_ELITE.scale - 1) * eMul));
    this.maxHp = Math.round(cfg.hp * (this.elite ? MONSTER_ELITE.hp : 1));
    this.hp = this.maxHp;
    /* 접촉·원거리 공격력 — 엘리트는 1.3배 */
    this.dmg = Math.max(1, Math.round(cfg.dmg * (this.elite ? MONSTER_ELITE.atk : 1)));
    this.vx = 0; this.vy = 0;
    this.onGround = true;
    this.facing = Math.random() < 0.5 ? -1 : 1;
    this.state = 'walk';
    this.hurtTimer = 0;
    this.deadTimer = 0;
    this.anim = Math.random() * 3;
    this.hopTimer = rand(0.4, 1.4);
    this.charge = 0;
    this.minion = false;
    this.landK = 0;   // 착지 스쿼시 연출용 (그래픽 전용)
    /* ---------- v40 — 상태이상 (기절·둔화·빙결·화상·출혈·방어 붕괴) ---------- */
    this.status = { stun: 0, slow: 0, freeze: 0, burn: 0, burnTick: 0, bleed: 0, bleedTick: 0, defdown: 0, slowMul: 1 };
    this.statusFx = 0;      // 표시용 누적 시간

    /* 보스 전용 상태 */
    this.phase = 'idle';
    this.phaseTimer = 1.4;
    this.actionCd = 2.0;
    this.pose = 'stand';
    this.pattern = null;
    this.slamFlash = 0;
    /* 5단계: 별빛 정령 원거리 사격 / 2차 보스 상태 */
    this.shotCd = rand(1.2, 2.8);
    this.dashCd = rand(1.8, 3.1);
    this.dashT = 0;
    this.b2phase = 'idle';
    this.b2Timer = 1.6;
    this.b2Cd = 2.2;
    this.b3phase = 'idle';
    this.b3Timer = 0;
    this.b3Cd = 2.0;
    /* 3차 레이드 보스 — 시간의 수호자 크로노스 */
    this.b4phase = 'idle';
    this.b4Timer = 0;
    this.b4Cd = rand(1.8, 2.6);
    this.b4Tier = 1;
    this.resTimer = 0;      // E 선율 공명을 기다리는 창(초)
    this.resonated = 0;     // 이번 공명에서 받은 선율 횟수
    this.resDone = {};      // 70% / 42% 공명 1회씩
    this.b4Stun = 0;        // 공명 보상 — 짧은 시간 정지
    this.rage = false;
    this.hover = Math.random() * 6.28;
    /* 검수 반영 — 보스 진정/계승 분기: HP 임계값에서 공격을 멈추고 기타 선율(E)을 기다린다 */
    this.calmReady = false;
    this.calmed = false;
    this.calmTimer = 0;
    this.calmRatio = cfg.boss ? ((typeof Story !== 'undefined' && Story.bossCalm) ? Story.bossCalm(type).ratio : (type === 'boss2' ? 0.15 : 0.2)) : 0;
    /* 3단계 — 제11장 최종 결전(3페이즈) 전용 상태 */
    this.finalRaid = false;
    this.raidPhase = 1;
    this.raidCd = 2.4;
    this.emptyCd = 2.0;
    this.emptyBeat = null;
    this.tellOn = false;
  }

  update(dt, game) {
    this.anim += dt;
    if (this.landK > 0) this.landK = Math.max(0, this.landK - dt * 3.4);
    if (this.state === 'dead') {
      this.deadTimer += dt;
      return;
    }
    /* v40 — 상태이상 타이머 · 지속 피해 */
    this.tickStatus(dt, game);
    /* 3단계 — 제11장 최종 결전: 페이즈별 전용 진행 */
    if (this.finalRaid) {
      this.updateFinalRaid(dt, game);
      return;
    }
    /* 진정 대기 — 공격·이동을 멈추고 조용히 앉아 있다 (연주 입력을 기다림) */
    if (this.state === 'calm') {
      this.calmTimer = Math.max(0, this.calmTimer - dt);
      this.vx = approach(this.vx, 0, 900 * dt);
      this.pose = 'crouch';
      this.vy = Math.min(this.vy + GRAV * dt, MAX_FALL);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.land(game);
      if (this.calmed && this.calmTimer <= 0) {
        this.hp = 0;
        this.die(game);
      }
      return;
    }
    /* 3차 레이드 보스 — 선율 공명 창: 공격을 멈추고 E 를 기다린다 */
    if (this.state === 'resonate') {
      this.resTimer = Math.max(0, this.resTimer - dt);
      this.pose = 'cast';
      this.vx = approach(this.vx, 0, 900 * dt);
      this.vy = Math.min(this.vy + GRAV * dt, MAX_FALL);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.land(game);
      if (this.resTimer <= 0) this.endResonance(game);
      return;
    }
    /* v40 — 기절·빙결: 움직이지도 공격하지도 못한다 (중력과 착지만 적용) */
    if (this.status.stun > 0 || this.status.freeze > 0) {
      this.pose = this.status.freeze > 0 ? 'stand' : 'crouch';
      this.vx = approach(this.vx, 0, 900 * dt);
      this.vy = Math.min(this.vy + GRAV * dt, MAX_FALL);
      this.x += this.vx * dt * 0.25;
      this.y += this.vy * dt;
      this.land(game);
      return;
    }
    if (this.isBoss) {
      /* HP 임계값에 닿았는지 매 프레임 확인 — 연주 입력을 기다리는 진정 상태로 */
      if (!this.calmReady && this.hp <= this.maxHp * this.calmRatio) {
        this.enterCalm(game);
        return;
      }
      if (this.type === 'boss2' || this.type === 'boss_whale') this.updateBoss2(dt, game);
      else if (this.type === 'boss3' || this.type === 'boss_mail') this.updateBoss3(dt, game);
      else if (this.type === 'boss4') this.updateBoss4(dt, game);
      else this.updateBoss(dt, game);
      return;
    }

    if (this.hurtTimer > 0) {
      this.hurtTimer -= dt;
      this.vy = Math.min(this.vy + GRAV * dt, MAX_FALL);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.vx *= 0.9;
      this.land(game);
      if (this.hurtTimer <= 0) this.state = 'walk';
      return;
    }

    const p = game.player;
    const dx = p.x - this.x;
    const dist = Math.abs(dx);
    const chasing = !p.dead && dist < (this.type === 'wraith_sailor' ? 420 : 230) && Math.abs(p.y - this.y) < 110;

    if (chasing) {
      this.facing = dx > 0 ? 1 : -1;
      if (this.type === 'slime') {
        this.hopTimer -= dt;
        if (this.onGround && this.hopTimer <= 0) {
          this.vy = -270;
          this.vx = this.facing * 90;
          this.onGround = false;
          this.hopTimer = rand(0.85, 1.35);
        }
        if (this.onGround) this.vx = approach(this.vx, 0, 500 * dt);
      } else if (this.type === 'pig') {
        this.charge = Math.min(1, this.charge + dt * 0.8);
        this.vx = approach(this.vx, this.facing * (this.cfg.speed + 55), 500 * dt);
      } else if (this.type === 'star_sprite') {
        /* 별빛 정령 — 일정 거리를 두고 떠다니며 별을 쏀다 */
        const keep = dist < 150 ? -0.7 : 0.75;
        this.vx = approach(this.vx, this.facing * this.cfg.speed * keep, 300 * dt);
        this.shotCd -= dt;
        if (this.shotCd <= 0 && dist < 430 && Math.abs(p.y - this.y) < 130) {
          this.shotCd = rand(2.0, 3.1);
          game.spawnBolt({
            x: this.x + this.facing * 16, y: this.y - 30,
            vx: this.facing * this.cfg.ranged.speed,
            vy: clamp((p.y - 40 - (this.y - 30)) * 0.55, -110, 110),
            dmg: this.cfg.ranged.dmg, r: 9, color: '#bff2ff', kind: 'star'
          });
          Sound.play('bosscast');
        }
      } else if (this.type === 'cloud_spirit') {
        /* 구름 정령 — 거리를 두고 떠다니며 작은 별을 쏜다 */
        const keep = dist < 145 ? -0.72 : 0.74;
        this.vx = approach(this.vx, this.facing * this.cfg.speed * keep, 320 * dt);
        this.shotCd -= dt;
        if (this.shotCd <= 0 && dist < 430 && Math.abs(p.y - this.y) < 140) {
          this.shotCd = rand(1.9, 2.9);
          game.spawnBolt({
            x: this.x + this.facing * 16, y: this.y - this.h * 0.55,
            vx: this.facing * this.cfg.ranged.speed,
            vy: clamp((p.y - 40 - (this.y - this.h * 0.55)) * 0.5, -100, 100),
            dmg: this.cfg.ranged.dmg, r: 8, color: '#d8f2ff', kind: 'star'
          });
          Sound.play('bosscast');
        }
      } else if (this.type === 'clock_doll') {
        /* 태엽 인형 — 톱니를 굴려 쏘고, 가까우면 물러난다 */
        const keep = dist < 155 ? -0.55 : 0.6;
        this.vx = approach(this.vx, this.facing * this.cfg.speed * keep, 300 * dt);
        this.shotCd -= dt;
        if (this.shotCd <= 0 && dist < 400 && Math.abs(p.y - this.y) < 150) {
          this.shotCd = rand(2.2, 3.2);
          game.spawnBolt({
            x: this.x + this.facing * 14, y: this.y - this.h * 0.55,
            vx: this.facing * this.cfg.ranged.speed,
            vy: clamp((p.y - 42 - (this.y - this.h * 0.55)) * 0.55, -110, 110),
            dmg: this.cfg.ranged.dmg, r: 9, color: '#ffd06a', kind: 'gear'
          });
          Sound.play('boss2cast');
        }
      } else if (this.type === 'sky_knight') {
        /* 하늘 기사 — 창을 앞세우고 곧게 돌진 */
        this.charge = Math.min(1, this.charge + dt * 0.9);
        this.vx = approach(this.vx, this.facing * (this.cfg.speed + 60), 380 * dt);
      } else if (this.type === 'clock_guard') {
        /* 시계탑 수호병 — 느리지만 묵직하게 다가와 내리친다 */
        this.vx = approach(this.vx, this.facing * this.cfg.speed, 200 * dt);
        this.shotCd -= dt;
        if (this.shotCd <= 0 && dist < 130 && this.onGround && !p.dead) {
          this.shotCd = rand(3.0, 4.0);
          this.pose = 'slam';
          this.slamFlash = 0.3;
          game.spawnZone({ x: p.x, y: map.groundY, r: 66, dmg: this.dmg - 6, delay: 0.62, color: '#e2b45a' });
          game.shake(5);
          Sound.play('quake');
          game.addFloat(this.x, this.y - this.h - 16, '내리치기!', '#e2b45a', 12);
        }
      } else if (this.type === 'wraith_sailor') {
        this.dashCd -= dt;
        this.dashT = Math.max(0, this.dashT - dt);
        if (this.dashT > 0) {
          this.vx = this.facing * this.cfg.speed * 3.8;
        } else {
          const keep = dist < 125 ? -0.55 : 0.72;
          this.vx = approach(this.vx, this.facing * this.cfg.speed * keep, 320 * dt);
          if (this.dashCd <= 0 && dist < 250) {
            this.dashT = 0.42;
            this.dashCd = rand(2.5, 3.4);
            this.vx = this.facing * this.cfg.speed * 3.8;
            game.addFloat(this.x, this.y - this.h - 12, '망령 돌진!', '#c8dcff', 12);
          } else {
            this.shotCd -= dt;
            if (this.shotCd <= 0 && dist < 380) {
              this.shotCd = rand(2.2, 3.0);
              const sy = this.y - this.h * 0.55;
              const ang = Math.atan2((p.y - 38) - sy, p.x - this.x);
              game.spawnBolt({
                x: this.x + this.facing * 14, y: sy,
                vx: Math.cos(ang) * this.cfg.ranged.speed, vy: Math.sin(ang) * this.cfg.ranged.speed,
                dmg: this.cfg.ranged.dmg, r: 8, color: '#a9caff', kind: 'ghost'
              });
              Sound.play('bosscast');
            }
          }
        }
      } else {
        this.vx = approach(this.vx, this.facing * this.cfg.speed, 320 * dt);
      }
    } else {
      this.charge = Math.max(0, this.charge - dt);
      // 배회
      if (Math.abs(this.x - this.homeX) > 110) this.facing = this.x > this.homeX ? -1 : 1;
      if (this.onGround && Math.random() < dt * 0.5) this.facing *= -1;
      if (this.type === 'slime') {
        this.hopTimer -= dt;
        if (this.onGround && this.hopTimer <= 0) {
          this.vy = -230;
          this.vx = this.facing * 55;
          this.onGround = false;
          this.hopTimer = rand(1.2, 2.0);
        }
        if (this.onGround) this.vx = approach(this.vx, 0, 500 * dt);
      } else {
        this.vx = approach(this.vx, this.facing * this.cfg.speed * 0.55, 260 * dt);
      }
    }

    // 절벽 감지
    if (this.onGround && !chasing) {
      const map = MAPS[game.player.mapId];
      const aheadX = this.x + this.facing * (this.w / 2 + 8);
      const support = map.platforms.find(pl =>
        Math.abs(pl.y - this.y) < 3 && aheadX > pl.x && aheadX < pl.x + pl.w);
      if (!support && this.y < map.groundY) this.facing *= -1;
    }

    this.vy = Math.min(this.vy + GRAV * dt, MAX_FALL);
    /* v40 — 둔화·빙결은 실제 이동 속도에 반영 */
    this.x += this.vx * dt * this.status.slowMul;
    this.y += this.vy * dt;
    this.land(game);
    this.x = clamp(this.x, 20, MAPS[game.player.mapId].width - 20);
  }

  /* ---------------- 보스 AI ---------------- */
  updateBoss(dt, game) {
    const p = game.player;
    const map = MAPS[p.mapId];

    if (this.hurtTimer > 0) this.hurtTimer -= dt;
    if (this.slamFlash > 0) this.slamFlash = Math.max(0, this.slamFlash - dt);

    const dx = p.x - this.x;
    const dist = Math.abs(dx);
    if (!p.dead) this.facing = dx >= 0 ? 1 : -1;

    if (this.phase === 'idle') {
      this.pose = 'stand';
      this.vx = approach(this.vx, 0, 700 * dt);
      if (!p.dead && dist > 130 + this.w * 0.35) {
        this.vx = approach(this.vx, this.facing * this.cfg.speed, 260 * dt);
      }
      this.actionCd -= dt;
      if (this.actionCd <= 0 && !p.dead && !game.transition) {
        this.chooseBossPattern(game, dist);
      }
    } else if (this.phase === 'slam_wind') {
      this.pose = 'crouch';
      this.vx = approach(this.vx, 0, 900 * dt);
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.doSlam(game, false);
      }
    } else if (this.phase === 'jump_wind') {
      this.pose = 'crouch';
      this.vx = 0;
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.pose = 'air';
        this.vy = -830;
        this.vx = clamp((p.x - this.x) * 1.15, -330, 330);
        this.onGround = false;
        Sound.play('bossjump');
        game.addDust(this.x, this.y, 8);
        this.phase = 'jump_air';
      }
    } else if (this.phase === 'jump_air') {
      this.pose = 'air';
      this.vx = approach(this.vx, 0, 120 * dt);
      // 착지 판정은 아래 물리 처리 뒤에서
    } else if (this.phase === 'summon_wind') {
      this.pose = 'cast';
      this.vx = approach(this.vx, 0, 900 * dt);
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) this.doSummon(game);
    }

    const wasAir = !this.onGround;
    this.vy = Math.min(this.vy + GRAV * dt, MAX_FALL);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.land(game);
    this.x = clamp(this.x, 60 + this.w * 0.2, map.width - 60 - this.w * 0.2);

    if (wasAir && this.onGround && this.phase === 'jump_air') {
      this.doSlam(game, true);
    }
  }

  /* ---------------- 2차 보스: 별빛 수호자 아르카 ---------------- */
  updateBoss2(dt, game) {
    const p = game.player;
    const map = MAPS[p.mapId];
    if (this.hurtTimer > 0) this.hurtTimer -= dt;
    if (this.slamFlash > 0) this.slamFlash = Math.max(0, this.slamFlash - dt);
    this.hover += dt;
    const dx = p.x - this.x;
    const dist = Math.abs(dx);
    if (!p.dead) this.facing = dx >= 0 ? 1 : -1;

    /* HP 50% 이하 → 격노: 패턴이 빨라지고 탄 수가 늘어난다 */
    if (!this.rage && this.hp <= this.maxHp * 0.5) {
      this.rage = true;
      this.b2phase = 'idle';
      this.b2Cd = 0.9;
      Sound.play('boss2warn');
      game.addFloat(this.x, this.y - this.h - 26, '별빛이 격해져요!', '#c8a8ff', 16);
      game.shake(6);
      /* v45 — 격노 전환: 발밑 인장이 크게 번지고 어두운 기운이 모인다 */
      if (game.fxBossTell) game.fxBossTell(this, 'rage', { r: 120, life: 1.1 });
      game.addEffect({ type: 'darkWave', x: this.x, y: this.y - this.h * 0.4, r: 150, color: '#a06ad0', body: 'rgba(16,8,26,0.8)', seed: 3, life: 0.8, maxLife: 0.8 });
    }

    if (this.b2phase === 'idle') {
      this.pose = 'stand';
      const want = dist > 300 + this.w * 0.4 ? this.facing * this.cfg.speed
        : dist < 180 + this.w * 0.4 ? -this.facing * this.cfg.speed * 0.8 : 0;
      this.vx = approach(this.vx, want, 260 * dt);
      this.b2Cd -= dt;
      if (this.b2Cd <= 0 && !p.dead && !game.transition) this.chooseBoss2Pattern(game, dist);
    } else if (this.b2phase === 'volley_wind' || this.b2phase === 'zone_wind' || this.b2phase === 'summon_wind') {
      this.pose = 'cast';
      this.vx = approach(this.vx, 0, 900 * dt);
      this.b2Timer -= dt;
      if (this.b2Timer <= 0) {
        if (this.b2phase === 'volley_wind') this.doVolley(game);
        else if (this.b2phase === 'zone_wind') this.doZones(game);
        else this.doSummon2(game);
      }
    }

    this.vy = Math.min(this.vy + GRAV * dt, MAX_FALL);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.land(game);
    this.x = clamp(this.x, 60 + this.w * 0.2, map.width - 60 - this.w * 0.2);
  }

  chooseBoss2Pattern(game, dist) {
    const minions = game.monsters.filter(m => m !== this && m.minion && m.state !== 'dead').length;
    const r = Math.random();
    let pattern;
    if (minions < 2 && r < 0.2) pattern = 'summon';
    else if (r < 0.62) pattern = 'volley';
    else pattern = 'zone';
    this.pattern = pattern;
    if (pattern === 'volley') {
      this.b2phase = 'volley_wind';
      this.b2Timer = this.rage ? 0.42 : 0.6;
      Sound.play('boss2warn');
      game.addFloat(this.x, this.y - this.h - 26, '별빛 탄막!', '#bff2ff', 15);
      if (game.fxBossTell) game.fxBossTell(this, 'volley', { x: this.x, y: this.y, r: 56, life: this.b2Timer, ay: this.x + this.facing * this.w * 0.3, lift: this.h * 0.62 });
    } else if (pattern === 'zone') {
      this.b2phase = 'zone_wind';
      this.b2Timer = this.rage ? 0.6 : 0.8;
      Sound.play('boss2warn');
      game.addFloat(this.x, this.y - this.h - 26, '별이 떨어져요!', '#c8a8ff', 15);
      if (game.fxBossTell) game.fxBossTell(this, 'zone', { x: this.x, y: this.y, r: 62, life: this.b2Timer });
    } else {
      this.b2phase = 'summon_wind';
      this.b2Timer = 0.6;
      Sound.play('boss2cast');
      game.addFloat(this.x, this.y - this.h - 26, this.type === 'boss_whale' ? '안개 정령 소환!' : '정령 소환!', '#c8ffb0', 14);
      if (game.fxBossTell) game.fxBossTell(this, 'summon', { x: this.x, y: this.y, r: 50, life: 0.6 });
    }
  }

  /** 별빛 탄막 — 플레이어를 향해 부채꼴로 별을 날린다 */
  doVolley(game) {
    const p = game.player;
    const n = this.rage ? 5 : 3;
    const baseY = this.y - this.h * 0.62;
    const ang0 = Math.atan2((p.y - 42) - baseY, p.x - this.x);
    for (let i = 0; i < n; i++) {
      const spread = (i - (n - 1) / 2) * (this.rage ? 0.14 : 0.17);
      const ang = ang0 + spread;
      const sp = this.rage ? 390 : 330;
      game.spawnBolt({
        x: this.x + Math.cos(ang) * this.w * 0.3, y: baseY,
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        dmg: this.dmg - 6, r: 10, color: '#cfe4ff', kind: 'star', dark: true
      });
    }
    Sound.play('boss2cast');
    game.shake(4);
    this.b2phase = 'idle';
    this.b2Cd = this.rage ? rand(1.3, 1.9) : rand(1.9, 2.6);
  }

  /** 장판 — 플레이어 발밑에 별이 떨어질 자리를 예고한 뒤 폭발 */
  doZones(game) {
    const p = game.player;
    const map = MAPS[p.mapId];
    const spots = this.rage ? [0, -150, 150, -300, 300] : [0, -130, 130];
    for (const off of spots) {
      const x = clamp(p.x + off, 60, map.width - 60);
      game.spawnZone({
        x, y: off === 0 ? p.y : map.groundY,
        r: 60, dmg: this.dmg + 4, delay: this.rage ? 0.72 : 0.9,
        color: '#a06ad0', pal: game.bossPalette ? game.bossPalette(this) : null
      });
    }
    game.addEffect({ type: 'ring', x: this.x, y: this.y - this.h * 0.5, life: 0.5, maxLife: 0.5 });
    Sound.play('magic');
    this.b2phase = 'idle';
    this.b2Cd = rand(2.0, 2.8);
  }

  doSummon2(game) {
    const map = MAPS[game.player.mapId];
    const n = this.rage ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const x = clamp(this.x + rand(-190, 190), 80, map.width - 80);
      const unit = this.type === 'boss_whale' ? 'cloud_spirit' : 'star_sprite';
      const m = new Monster(unit, x, 452, { rollElite: false });
      m.minion = true;
      game.monsters.push(m);
      game.addSparkle(x, 452 - 30, '#cff0ff', 14);
      if (game.fxBossSummon) game.fxBossSummon(this, x, 452, '#a06ad0');
    }
    Sound.play('bosscast');
    this.b2phase = 'idle';
    this.b2Cd = rand(2.6, 3.4);
  }

  /* ---------------- 3차 보스: 유령 선장 루카 ---------------- */
  updateBoss3(dt, game) {
    const p = game.player;
    const map = MAPS[p.mapId];
    if (this.hurtTimer > 0) this.hurtTimer -= dt;
    if (this.slamFlash > 0) this.slamFlash = Math.max(0, this.slamFlash - dt);
    const dx = p.x - this.x;
    const dist = Math.abs(dx);
    if (!p.dead) this.facing = dx >= 0 ? 1 : -1;

    if (!this.rage && this.hp <= this.maxHp * 0.5) {
      this.rage = true;
      this.b3phase = 'idle';
      this.b3Cd = 0.7;
      Sound.play('boss3warn');
      game.addFloat(this.x, this.y - this.h - 28, '안개가 격해져요!', '#b7d8df', 16);
      game.shake(7);
      if (game.fxBossTell) game.fxBossTell(this, 'rage', { r: 118, life: 1.1 });
      game.addEffect({ type: 'darkWave', x: this.x, y: this.y - this.h * 0.4, r: 150, color: '#5aa0b0', body: 'rgba(6,16,22,0.8)', seed: 5, life: 0.8, maxLife: 0.8 });
    }

    if (this.b3phase === 'idle') {
      this.pose = 'stand';
      const speed = this.cfg.speed * (this.rage ? 1.35 : 1);
      const want = dist > 250 + this.w * 0.3 ? this.facing * speed : (dist < 120 + this.w * 0.35 ? -this.facing * speed * 0.55 : 0);
      this.vx = approach(this.vx, want, 280 * dt);
      this.b3Cd -= dt;
      if (this.b3Cd <= 0 && !p.dead && !game.transition) this.chooseBoss3Pattern(game, dist);
    } else {
      this.pose = this.b3phase === 'anchor_wind' ? 'crouch' : 'cast';
      this.vx = approach(this.vx, 0, 900 * dt);
      this.b3Timer -= dt;
      if (this.b3Timer <= 0) {
        if (this.b3phase === 'anchor_wind') this.doBoss3Anchor(game);
        else if (this.b3phase === 'shanty_wind') this.doBoss3Shanty(game);
        else if (this.b3phase === 'fog_wind') this.doBoss3Fog(game);
        else this.doBoss3Summon(game);
      }
    }
    this.vy = Math.min(this.vy + GRAV * dt, MAX_FALL);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.land(game);
    this.x = clamp(this.x, 60 + this.w * 0.2, map.width - 60 - this.w * 0.2);
  }

  chooseBoss3Pattern(game, dist) {
    const minions = game.monsters.filter(m => m !== this && m.minion && m.state !== 'dead').length;
    const r = Math.random();
    const pattern = minions < 2 && r < 0.18 ? 'summon'
      : (dist < 180 + this.w * 0.3 && r < 0.53 ? 'anchor' : r < 0.78 ? 'shanty' : 'fog');
    this.pattern = pattern;
    const haste = this.rage ? 0.72 : 1;
    if (pattern === 'anchor') {
      this.b3phase = 'anchor_wind'; this.b3Timer = 0.72 * haste;
      Sound.play('boss3warn'); game.addFloat(this.x, this.y - this.h - 24, '닻 내리치기!', '#d0c6b1', 15);
      if (game.fxBossTell) game.fxBossTell(this, 'anchor', { x: this.x, y: this.y, r: 86, life: this.b3Timer });
    } else if (pattern === 'shanty') {
      this.b3phase = 'shanty_wind'; this.b3Timer = 0.62 * haste;
      Sound.play('boss3warn'); game.addFloat(this.x, this.y - this.h - 24, '뱃노래 탄막!', '#a9caff', 15);
      if (game.fxBossTell) game.fxBossTell(this, 'volley', { x: this.x, y: this.y, r: 54, life: this.b3Timer, ay: this.x + this.facing * this.w * 0.3, lift: this.h * 0.62 });
    } else if (pattern === 'fog') {
      this.b3phase = 'fog_wind'; this.b3Timer = 0.65 * haste;
      Sound.play('magic'); game.addFloat(this.x, this.y - this.h - 24, '안개 장판!', '#b8d7d6', 15);
      if (game.fxBossTell) game.fxBossTell(this, 'zone', { x: this.x, y: this.y, r: 58, life: this.b3Timer });
    } else {
      this.b3phase = 'summon_wind'; this.b3Timer = 0.72 * haste;
      Sound.play('bosscast'); game.addFloat(this.x, this.y - this.h - 24, this.type === 'boss_mail' ? '봉투 정령 소환!' : '망령 선원 소환!', '#c8dcff', 14);
      if (game.fxBossTell) game.fxBossTell(this, 'summon', { x: this.x, y: this.y, r: 50, life: this.b3Timer });
    }
  }

  doBoss3Anchor(game) {
    this.pose = 'slam'; this.slamFlash = 0.35;
    game.emitShockwave(this.x, this.y, this.dmg, true);
    game.addEffect({ type: 'slam', x: this.x, y: this.y, life: 0.68, maxLife: 0.68, big: true, color: '#9a856a' });
    /* v45 — 닻이 박히는 무게: 어두운 파동 + 갈라진 땅 + 검은 물보라 */
    if (game.fxBossSlam) game.fxBossSlam(this, true);
    for (let i = 0; i < 8; i++) {
      game.addEffect({ type: 'wisp', x: this.x + rand(-40, 40), y: this.y - rand(6, 30), life: rand(0.5, 0.9), maxLife: 0.9, vx: rand(-60, 60), vy: rand(-70, -20), color: '#4a8a9a', dark: true, r: rand(2, 4) });
    }
    Sound.play('quake'); game.shake(this.rage ? 15 : 12);
    this.b3phase = 'idle'; this.b3Cd = this.rage ? rand(1.0, 1.5) : rand(1.8, 2.5);
  }

  doBoss3Shanty(game) {
    const p = game.player;
    const n = this.rage ? 7 : 5;
    const sy = this.y - this.h * 0.62;
    const base = Math.atan2((p.y - 40) - sy, p.x - this.x);
    for (let i = 0; i < n; i++) {
      const angle = base + (i - (n - 1) / 2) * (this.rage ? 0.13 : 0.17);
      const speed = this.rage ? 390 : 330;
      game.spawnBolt({
        x: this.x + Math.cos(angle) * this.w * 0.3, y: sy,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        dmg: this.dmg - 7, r: 9, color: '#b8d6ff', kind: 'ghost', dark: true
      });
    }
    Sound.play('boss3cast'); game.shake(4);
    this.b3phase = 'idle'; this.b3Cd = this.rage ? rand(1.1, 1.6) : rand(1.8, 2.5);
  }

  doBoss3Fog(game) {
    const p = game.player;
    const map = MAPS[game.player.mapId];
    const spread = this.rage ? 105 : 78;
    for (const side of [-1, 1]) {
      const x = clamp(p.x + side * spread + rand(-18, 18), 60, map.width - 60);
      game.spawnZone({ x, y: map.groundY, r: this.rage ? 76 : 66, dmg: this.dmg - 5, delay: this.rage ? 0.56 : 0.78, color: '#5aa0b0', pal: game.bossPalette ? game.bossPalette(this) : null });
      /* v45 — 안개가 낮게 깔리는 예고 */
      game.addEffect({ type: 'wisp', x: x + rand(-30, 30), y: map.groundY - 20, life: 0.9, maxLife: 0.9, vx: rand(-30, 30), vy: rand(-26, -8), color: '#4a8a9a', dark: true, r: rand(3, 5), delay: rand(0, 0.2) });
    }
    game.addEffect({ type: 'ring', x: p.x, y: map.groundY - 25, life: 0.55, maxLife: 0.55, color: '#b8d7d6' });
    Sound.play('magic');
    this.b3phase = 'idle'; this.b3Cd = this.rage ? rand(1.2, 1.8) : rand(2.0, 2.8);
  }

  doBoss3Summon(game) {
    const map = MAPS[game.player.mapId];
    const minions = game.monsters.filter(m => m !== this && m.minion && m.state !== 'dead').length;
    const count = Math.min(this.rage ? 2 : 1, 2 - minions);
    for (let i = 0; i < count; i++) {
      const x = clamp(this.x + rand(-180, 180), 80, map.width - 80);
      const unit = this.type === 'boss_mail' ? 'cloud_spirit' : 'wraith_sailor';
      const m = new Monster(unit, x, map.groundY, { rollElite: false });
      m.minion = true; game.monsters.push(m);
      game.addSparkle(x, map.groundY - 38, '#b8d6ff', 15);
      if (game.fxBossSummon) game.fxBossSummon(this, x, map.groundY, '#5aa0b0');
    }
    Sound.play('bosscast');
    this.b3phase = 'idle'; this.b3Cd = this.rage ? rand(2.0, 2.6) : rand(2.8, 3.5);
  }

  /* ============================================================
     3차 레이드 보스 — 시간의 수호자 크로노스
       · 3단계 패턴: 진자 강타 → 톱니 탄막 → 시간 장판 → 태엽 인형 소환
       · HP 70% / 42% 에서 시간을 멈추고 E 선율 공명을 기다린다
       · HP 12% 에서는 진정 상태 — E 로 마무리해야 한다
     ============================================================ */
  /* ============================================================
     3단계 — 제11장 「울리지 않은 끝음」 최종 결전
       1페이즈: E 봉인 · 빈 박 위에서 초침을 흘려보낸다 (HP 60%까지)
       2페이즈: 되감기 — 인연의 화음이 침묵 게이지를 되돌린다 (Game 연출)
       3페이즈: 합주 게이지 — E로 마지막 소절을 연주해 끝음을 올린다
     ============================================================ */
  setupFinalRaid() {
    this.finalRaid = true;
    this.raidPhase = 1;
    this.maxHp = 1800;
    this.hp = 1800;
    this.dmg = 30;
    this.b4Tier = 1;
    this.resDone = { a: true, b: true };
    this.calmReady = false;
    this.calmed = false;
    this.state = 'walk';
    this.raidCd = 2.4;
    this.emptyCd = 2.0;
    this.emptyBeat = null;
    this.tellOn = false;
    this.pose = 'stand';
    return this;
  }

  updateFinalRaid(dt, game) {
    const p = game.player;
    const map = MAPS[p.mapId];
    const raid = game.raid;
    if (this.hurtTimer > 0) this.hurtTimer -= dt;
    this.vy = Math.min(this.vy + GRAV * dt, MAX_FALL);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.land(game);
    this.x = clamp(this.x, 80 + this.w * 0.2, map.width - 80 - this.w * 0.2);
    const dx = p.x - this.x;
    if (!p.dead) this.facing = dx >= 0 ? 1 : -1;
    if (!raid) { this.vx = approach(this.vx, 0, 900 * dt); return; }
    if (raid.phase === 1) {
      this.pose = 'stand';
      const speed = this.cfg.speed * 0.8;
      const want = Math.abs(dx) > 280 ? this.facing * speed : (Math.abs(dx) < 170 ? -this.facing * speed * 0.4 : 0);
      this.vx = approach(this.vx, want, 260 * dt);
      this.emptyCd -= dt;
      if (this.emptyCd <= 0) {
        this.emptyCd = rand(4.0, 5.2);
        this.emptyBeat = { x: clamp(p.x + rand(-140, 140), 180, map.width - 180), t: 2.8, life: 2.8 };
        game.addEffect({ type: 'magicCircle', x: this.emptyBeat.x, y: map.groundY - 4, life: 2.8, maxLife: 2.8, r: 58, color: '#ffe6a0' });
        if (typeof UI !== 'undefined') UI.toast('빈 박이 바닥에 드러나요 — 그 위에서 초침을 흘려보내세요', '#ffe6a0');
      }
      if (this.emptyBeat) {
        this.emptyBeat.t -= dt;
        if (this.emptyBeat.t <= 0) this.emptyBeat = null;
      }
      this.raidCd -= dt;
      /* v45 — 공격이 나가기 전 마지막 0.5초에 어두운 기운이 모인다 (피해 타이밍은 그대로) */
      if (!this.tellOn && this.raidCd > 0 && this.raidCd < 0.5) {
        this.tellOn = true;
        if (game.fxBossTell) game.fxBossTell(this, 'raid', { r: 66, life: this.raidCd });
      }
      if (this.raidCd <= 0 && !p.dead && !game.transition) { this.tellOn = false; this.raidAttack(game); }
    } else if (raid.phase === 2) {
      this.pose = 'cast';
      this.vx = approach(this.vx, 0, 900 * dt);
    } else {
      this.pose = 'cast';
      this.vx = approach(this.vx, 0, 900 * dt);
      const prog = raid.notes ? Math.min(1, raid.noteIdx / raid.notes) : 0;
      this.hp = Math.max(1, Math.ceil(this.maxHp * (0.30 - 0.30 * prog)));
    }
  }

  raidAttack(game) {
    const p = game.player;
    const map = MAPS[p.mapId];
    this.raidCd = rand(2.1, 3.0);
    const eb = this.emptyBeat;
    const onBeat = !!(eb && Math.abs(p.x - eb.x) < 66 && p.y > map.groundY - 90);
    const r = Math.random();
    if (r < 0.46) {
      /* 초침 강타 — 빈 박 위에 서 있으면 흘려보내고, 초침이 흔들린다 */
      if (onBeat) {
        const d = Math.round(this.maxHp * 0.06);
        this.hp = Math.max(Math.ceil(this.maxHp * 0.60), this.hp - d);
        game.addFloat(p.x, p.y - 104, '빈 박 — 초침이 흔들려요', '#ffe6a0', 16);
        game.addSparkle(eb.x, map.groundY - 30, '#ffe6a0', 24);
        game.addEffect({ type: 'shockRing', x: eb.x, y: map.groundY - 10, life: 0.5, maxLife: 0.5, r: 90, color: '#ffe6a0', thin: true });
        game.shake(5);
        Sound.play('guitar');
        this.emptyBeat = null;
      } else {
        this.pose = 'slam';
        this.slamFlash = 0.4;
        game.emitShockwave(this.x, this.y, this.dmg, true);
        game.addEffect({ type: 'slam', x: this.x, y: this.y, life: 0.8, maxLife: 0.8, big: true, color: '#ffe6a0' });
        /* v45 — 조율사의 초침 강타는 금빛이 아닌 먹빛으로 내리꽂힌다 */
        if (game.fxBossSlam) game.fxBossSlam(this, true);
        game.shake(14);
        Sound.play('quake');
      }
    } else if (r < 0.80) {
      const sy = this.y - this.h * 0.62;
      const base = Math.atan2((p.y - 40) - sy, p.x - this.x);
      for (let i = 0; i < 5; i++) {
        const ang = base + (i - 2) * 0.15;
        game.spawnBolt({ x: this.x + Math.cos(ang) * this.w * 0.3, y: sy, vx: Math.cos(ang) * 330, vy: Math.sin(ang) * 330, dmg: this.dmg - 9, r: 10, color: '#ffd06a', kind: 'gear', dark: true });
      }
      game.addEffect({ type: 'ring', x: this.x, y: sy, life: 0.4, maxLife: 0.4 });
      game.addEffect({ type: 'auraOrb', x: this.x + this.facing * this.w * 0.3, y: sy, r: 30, dark: true, color: '#c05a6a', life: 0.3, maxLife: 0.3 });
      Sound.play('chronoscast');
    } else {
      for (const off of [0, -150, 150]) {
        game.spawnZone({ x: clamp(p.x + off, 60, map.width - 60), y: map.groundY, r: 62, dmg: this.dmg - 5, delay: 0.82, color: '#a06ad0', pal: game.bossPalette ? game.bossPalette(this) : null });
      }
      Sound.play('magic');
    }
  }

  updateBoss4(dt, game) {
    const p = game.player;
    const map = MAPS[p.mapId];
    if (this.hurtTimer > 0) this.hurtTimer -= dt;
    if (this.slamFlash > 0) this.slamFlash = Math.max(0, this.slamFlash - dt);
    if (this.b4Stun > 0) this.b4Stun = Math.max(0, this.b4Stun - dt);
    const dx = p.x - this.x;
    const dist = Math.abs(dx);
    if (!p.dead) this.facing = dx >= 0 ? 1 : -1;

    const ratio = this.maxHp > 0 ? this.hp / this.maxHp : 1;
    if (this.b4Tier < 2 && ratio <= 0.55) {
      this.b4Tier = 2;
      this.rage = true;
      this.b4phase = 'idle';
      this.b4Cd = 0.8;
      Sound.play('chronowarn');
      game.addFloat(this.x, this.y - this.h - 30, '시간이 빨라져요!', '#ffe6a0', 17);
      game.shake(7);
      if (game.fxBossTell) game.fxBossTell(this, 'rage', { r: 122, life: 1.0 });
      game.addEffect({ type: 'darkWave', x: this.x, y: this.y - 24, r: 160, color: '#c05a6a', body: 'rgba(24,6,18,0.82)', seed: 2, life: 0.75, maxLife: 0.75 });
    }
    if (this.b4Tier < 3 && ratio <= 0.28) {
      this.b4Tier = 3;
      this.b4phase = 'idle';
      this.b4Cd = 0.6;
      Sound.play('chronowarn');
      game.addFloat(this.x, this.y - this.h - 30, '초침이 미쳐 가요!', '#ffd06a', 18);
      game.shake(9);
      game.addEffect({ type: 'pillar', x: this.x, y: this.y, life: 1.2, maxLife: 1.2, color: '#ffe6a0' });
      if (game.fxBossTell) game.fxBossTell(this, 'rage', { r: 140, life: 1.2 });
      game.addEffect({ type: 'darkWave', x: this.x, y: this.y - 24, r: 190, color: '#c05a6a', body: 'rgba(24,6,18,0.86)', seed: 4, life: 0.9, maxLife: 0.9 });
    }
    /* HP 70% / 42% — 시간 정지 + 선율 공명 창 */
    if (!this.resDone.a && ratio <= 0.7) {
      this.resDone.a = true;
      this.enterResonance(game);
      return;
    }
    if (!this.resDone.b && ratio <= 0.42) {
      this.resDone.b = true;
      this.enterResonance(game);
      return;
    }

    if (this.b4Stun > 0) {
      this.pose = 'crouch';
      this.vx = approach(this.vx, 0, 900 * dt);
    } else if (this.b4phase === 'idle') {
      this.pose = 'stand';
      const speed = this.cfg.speed * (this.b4Tier >= 2 ? 1.25 : 1);
      const want = dist > 300 + this.w * 0.35 ? this.facing * speed : (dist < 190 + this.w * 0.3 ? -this.facing * speed * 0.7 : 0);
      this.vx = approach(this.vx, want, 280 * dt);
      this.b4Cd -= dt;
      if (this.b4Cd <= 0 && !p.dead && !game.transition) this.chooseBoss4Pattern(game, dist);
    } else {
      this.pose = (this.b4phase === 'pendulum_wind' || this.b4phase === 'rewind_wind') ? 'crouch' : 'cast';
      this.vx = approach(this.vx, 0, 900 * dt);
      this.b4Timer -= dt;
      if (this.b4Timer <= 0) {
        if (this.b4phase === 'pendulum_wind') this.doBoss4Pendulum(game);
        else if (this.b4phase === 'gear_wind') this.doBoss4Gears(game);
        else if (this.b4phase === 'zone_wind') this.doBoss4Zones(game);
        else if (this.b4phase === 'summon_wind') this.doBoss4Summon(game);
        else this.doBoss4Rewind(game);
      }
    }
    this.vy = Math.min(this.vy + GRAV * dt, MAX_FALL);
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.land(game);
    this.x = clamp(this.x, 60 + this.w * 0.2, map.width - 60 - this.w * 0.2);
  }

  chooseBoss4Pattern(game, dist) {
    const minions = game.monsters.filter(m => m !== this && m.minion && m.state !== 'dead').length;
    const r = Math.random();
    const tier = this.b4Tier;
    let pattern;
    if (minions < 2 && r < 0.14) pattern = 'summon';
    else if (tier >= 3) pattern = r < 0.32 ? 'pendulum' : r < 0.56 ? 'gear' : r < 0.78 ? 'rewind' : 'zone';
    else if (tier === 2) pattern = r < 0.28 ? 'pendulum' : r < 0.54 ? 'gear' : r < 0.74 ? 'rewind' : 'zone';
    else pattern = dist < 190 && r < 0.5 ? 'pendulum' : r < 0.55 ? 'gear' : r < 0.8 ? 'zone' : 'summon';
    this.pattern = pattern;
    const haste = tier >= 3 ? 0.66 : tier === 2 ? 0.82 : 1;
    if (pattern === 'pendulum') {
      this.b4phase = 'pendulum_wind'; this.b4Timer = 0.85 * haste;
      Sound.play('chronowarn'); game.addFloat(this.x, this.y - this.h - 26, '시계 진자 강타!', '#ffe6a0', 15);
      if (game.fxBossTell) game.fxBossTell(this, 'pendulum', { x: this.x, y: this.y, r: 92, life: this.b4Timer });
    } else if (pattern === 'gear') {
      this.b4phase = 'gear_wind'; this.b4Timer = 0.6 * haste;
      Sound.play('chronoscast'); game.addFloat(this.x, this.y - this.h - 26, '톱니 탄막!', '#ffd06a', 15);
      if (game.fxBossTell) game.fxBossTell(this, 'volley', { x: this.x, y: this.y, r: 58, life: this.b4Timer, ay: this.x + this.facing * this.w * 0.3, lift: this.h * 0.62 });
    } else if (pattern === 'zone') {
      this.b4phase = 'zone_wind'; this.b4Timer = 0.72 * haste;
      Sound.play('magic'); game.addFloat(this.x, this.y - this.h - 26, '멈춘 순간!', '#c8a8ff', 15);
      if (game.fxBossTell) game.fxBossTell(this, 'zone', { x: this.x, y: this.y, r: 62, life: this.b4Timer });
    } else if (pattern === 'rewind') {
      this.b4phase = 'rewind_wind'; this.b4Timer = 0.66 * haste;
      Sound.play('chronoscast'); game.addFloat(this.x, this.y - this.h - 26, '시간 역행!', '#8fd8ff', 15);
      if (game.fxBossTell) game.fxBossTell(this, 'rewind', { x: this.x, y: this.y, r: 70, life: this.b4Timer });
    } else {
      this.b4phase = 'summon_wind'; this.b4Timer = 0.78 * haste;
      Sound.play('bosscast'); game.addFloat(this.x, this.y - this.h - 26, '태엽 인형 소환!', '#e2b45a', 14);
      if (game.fxBossTell) game.fxBossTell(this, 'summon', { x: this.x, y: this.y, r: 52, life: this.b4Timer });
    }
  }

  doBoss4Pendulum(game) {
    this.pose = 'slam';
    this.slamFlash = 0.4;
    this.b4phase = 'idle';
    this.b4Cd = (this.b4Tier >= 3 ? rand(1.1, 1.6) : rand(1.8, 2.5));
    game.emitShockwave(this.x, this.y, this.dmg, true);
    game.addEffect({ type: 'slam', x: this.x, y: this.y, life: 0.8, maxLife: 0.8, big: true, color: '#ffe6a0' });
    game.addEffect({ type: 'shockRing', x: this.x, y: this.y - 10, life: 0.55, maxLife: 0.55, r: 120, color: '#ffe6a0' });
    game.addSparkle(this.x, this.y - 20, '#ffe6a0', 20);
    /* v45 — 진자가 박히는 무게: 남색 파동 + 갈라진 바닥 */
    if (game.fxBossSlam) game.fxBossSlam(this, true);
    Sound.play('quake');
    game.shake(15);
  }

  doBoss4Gears(game) {
    const p = game.player;
    const sy = this.y - this.h * 0.62;
    const n = this.b4Tier >= 3 ? 9 : this.b4Tier === 2 ? 7 : 5;
    const base = Math.atan2((p.y - 40) - sy, p.x - this.x);
    const spread = this.b4Tier >= 3 ? 0.16 : 0.14;
    for (let i = 0; i < n; i++) {
      const ang = base + (i - (n - 1) / 2) * spread;
      const sp = this.b4Tier >= 3 ? 380 : 330;
      game.spawnBolt({
        x: this.x + Math.cos(ang) * this.w * 0.3, y: sy,
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        dmg: this.dmg - 8, r: 10, color: '#ffd06a', kind: 'gear', dark: true
      });
    }
    game.addEffect({ type: 'ring', x: this.x, y: sy, life: 0.45, maxLife: 0.45 });
    Sound.play('chronoscast');
    game.shake(4);
    this.b4phase = 'idle';
    this.b4Cd = this.b4Tier >= 3 ? rand(1.2, 1.8) : rand(1.9, 2.7);
  }

  doBoss4Zones(game) {
    const p = game.player;
    const map = MAPS[p.mapId];
    const spots = this.b4Tier >= 3 ? [0, -170, 170, -340, 340] : this.b4Tier === 2 ? [0, -160, 160] : [0, -140, 140];
    for (const off of spots) {
      const x = clamp(p.x + off, 60, map.width - 60);
      game.spawnZone({ x, y: map.groundY, r: 62, dmg: this.dmg - 4, delay: this.b4Tier >= 3 ? 0.62 : 0.82, color: '#a06ad0', pal: game.bossPalette ? game.bossPalette(this) : null });
    }
    game.addEffect({ type: 'magicCircle', x: p.x, y: map.groundY - 6, life: 0.8, maxLife: 0.8, r: 70, color: '#c8a8ff' });
    Sound.play('magic');
    this.b4phase = 'idle';
    this.b4Cd = this.b4Tier >= 3 ? rand(1.4, 2.0) : rand(2.1, 2.9);
  }

  doBoss4Summon(game) {
    const map = MAPS[game.player.mapId];
    const n = this.b4Tier >= 2 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const x = clamp(this.x + rand(-190, 190), 80, map.width - 80);
      const m = new Monster('clock_doll', x, map.groundY, { rollElite: false });
      m.minion = true;
      game.monsters.push(m);
      game.addSparkle(x, map.groundY - 34, '#ffd06a', 14);
      if (game.fxBossSummon) game.fxBossSummon(this, x, map.groundY, '#c05a6a');
    }
    Sound.play('bosscast');
    this.b4phase = 'idle';
    this.b4Cd = rand(2.6, 3.4);
  }

  doBoss4Rewind(game) {
    const p = game.player;
    const map = MAPS[p.mapId];
    const fromX = this.x;
    game.addEffect({ type: 'shockRing', x: fromX, y: this.y - 40, life: 0.4, maxLife: 0.4, r: 60, color: '#8fd8ff' });
    game.addSparkle(fromX, this.y - 40, '#8fd8ff', 14);
    /* v45 — 시간이 접히는 자국: 출발/도착에 어두운 잔상과 톱니빛 파편 */
    game.addEffect({ type: 'sigil', x: fromX, y: this.y - 4, r: 58, owner: 'boss', color: '#5aa0b0', life: 0.5, maxLife: 0.5, linger: true });
    this.x = clamp(p.x + (p.x > map.width / 2 ? -170 : 170), 80, map.width - 80);
    this.y = map.groundY;
    this.vy = 0;
    this.onGround = true;
    this.facing = p.x > this.x ? 1 : -1;
    game.addEffect({ type: 'shockRing', x: this.x, y: this.y - 40, life: 0.4, maxLife: 0.4, r: 60, color: '#8fd8ff' });
    game.addEffect({ type: 'sigil', x: this.x, y: this.y - 4, r: 58, owner: 'boss', color: '#5aa0b0', life: 0.5, maxLife: 0.5, linger: true });
    for (let i = 0; i < 6; i++) {
      game.addEffect({ type: 'shard', x: this.x + rand(-20, 20), y: this.y - rand(10, 60), vx: rand(-40, 40), vy: rand(-90, -20), dark: true, color: '#2a0c1e', rim: '#8fd8ff', len: rand(5, 9), wide: 2, rot: rand(-3, 3), life: rand(0.3, 0.5), maxLife: 0.5 });
    }
    for (const off of [-90, 90]) {
      game.spawnZone({ x: clamp(this.x + off, 60, map.width - 60), y: map.groundY, r: 54, dmg: this.dmg - 10, delay: 0.55, color: '#5aa0b0', pal: game.bossPalette ? game.bossPalette(this) : null });
    }
    Sound.play('teleport');
    this.b4phase = 'idle';
    this.b4Cd = rand(1.5, 2.2);
  }

  /** 시간 정지 — 6초 동안 공격을 멈추고 E 선율 공명을 기다린다 */
  enterResonance(game) {
    if (this.calmReady || this.state === 'dead') return false;
    this.state = 'resonate';
    this.resTimer = 6.0;
    this.resonated = 0;
    this.pose = 'cast';
    this.vx = 0;
    this.b4phase = 'idle';
    if (game) {
      game.hazards = [];
      if (typeof Sound !== 'undefined') Sound.play('chronowarn');
      if (typeof UI !== 'undefined') UI.toast('크로노스가 시간을 멈췄어요 — E 기타 선율로 공명하세요', '#ffe6a0');
      if (typeof game.addFloat === 'function') game.addFloat(this.x, this.y - this.h - 34, '♪ E · 공명', '#ffe6a0', 19);
      game.addEffect({ type: 'melody', x: this.x, y: this.y - this.h / 2, life: 1.2, maxLife: 1.2, radius: 130, color: '#ffe6a0' });
    }
    return true;
  }

  /** 공명 창이 끝났을 때 — 선율을 받지 못하면 시간을 되감아 일부 회복 */
  endResonance(game) {
    if (this.state !== 'resonate') return false;
    this.state = this.calmed ? 'calm' : 'walk';
    if (!this.calmed && game) {
      const heal = Math.round(this.maxHp * 0.03);
      this.hp = Math.min(this.maxHp, this.hp + heal);
      if (typeof game.addFloat === 'function') game.addFloat(this.x, this.y - this.h - 30, '시간이 되감겨요', '#c8a8ff', 14);
      if (typeof UI !== 'undefined') UI.toast('공명하지 못했어요 — 크로노스가 초침을 되감았어요', '#c8a8ff');
    }
    this.b4phase = 'idle';
    this.b4Cd = rand(1.0, 1.8);
    return true;
  }

  /** E 선율 공명 — 큰 피해 + 잠시 시간 정지(3초 경직) */
  resonateByMelody(game) {
    if (this.state !== 'resonate') return false;
    this.resonated++;
    const dmg = Math.max(1, Math.round(this.maxHp * 0.08));
    this.hp = Math.max(1, this.hp - dmg);
    game.addDamage(this.x, this.y - this.h - 16, dmg, true, '#ffe6a0');
    game.addEffect({ type: 'shockRing', x: this.x, y: this.y - this.h / 2, life: 0.6, maxLife: 0.6, r: 110, color: '#ffe6a0' });
    game.addEffect({ type: 'pillar', x: this.x, y: this.y, life: 0.9, maxLife: 0.9, color: '#ffe6a0' });
    game.addSparkle(this.x, this.y - this.h / 2, '#ffe6a0', 26);
    game.addFloat(this.x, this.y - this.h - 48, '공명!', '#fff2c0', 20);
    game.shake(6);
    if (typeof Sound !== 'undefined') Sound.play('resonance');
    this.state = 'walk';
    this.b4Stun = 3.0;
    this.resTimer = 0;
    this.b4phase = 'idle';
    this.b4Cd = 1.2;
    if (this.hp <= this.maxHp * this.calmRatio) this.enterCalm(game);
    return true;
  }

  chooseBossPattern(game, dist) {
    const r = Math.random();
    const minions = game.monsters.filter(m => m !== this && m.minion && m.state !== 'dead').length;
    let pattern;
    if (dist > 280) pattern = r < 0.65 ? 'jump' : 'slam';
    else if (minions < 3 && r < 0.26) pattern = 'summon';
    else pattern = r < 0.62 ? 'slam' : 'jump';

    this.pattern = pattern;
    if (pattern === 'slam') {
      this.phase = 'slam_wind';
      this.phaseTimer = 0.82;
      this.pose = 'crouch';
      Sound.play('bosswarn');
      game.addFloat(this.x, this.y - this.h - 26, '지면 강타!', '#ffb04a', 15);
      game.fxBossTell(this, 'slam', { x: this.x, y: this.y, r: 84, life: 0.82 });
    } else if (pattern === 'jump') {
      this.phase = 'jump_wind';
      this.phaseTimer = 0.5;
      this.pose = 'crouch';
      Sound.play('bosswarn');
      game.addFloat(this.x, this.y - this.h - 26, '쿵 찍기!', '#ffb04a', 15);
      game.fxBossTell(this, 'jump', { x: game.player.x, y: game.player.y, r: 74, life: 0.5, ay: this.x, lift: this.h * 0.6 });
    } else {
      this.phase = 'summon_wind';
      this.phaseTimer = 0.7;
      this.pose = 'cast';
      Sound.play('bosscast');
      game.addFloat(this.x, this.y - this.h - 26, '소환!', '#c8ffb0', 15);
      game.fxBossTell(this, 'summon', { x: this.x, y: this.y, r: 54, life: 0.7 });
    }
  }

  doSlam(game, fromJump) {
    this.pose = 'slam';
    this.slamFlash = 0.3;
    this.phase = 'idle';
    this.phaseTimer = 0;
    this.actionCd = rand(1.7, 2.6);
    Sound.play('quake');
    game.shake(fromJump ? 14 : 12);
    game.addDust(this.x, this.y, fromJump ? 18 : 10);
    game.addBurst(this.x, this.y - 10);
    game.addEffect({ type: 'slam', x: this.x, y: this.y, life: 0.62, maxLife: 0.62, big: !!fromJump });
    /* v45 — 무거운 잔향: 어두운 파동·갈라진 땅·잔해 */
    if (game.fxBossSlam) game.fxBossSlam(this, !!fromJump);
    game.emitShockwave(this.x, this.y, this.dmg, fromJump);
  }

  doSummon(game) {
    this.pose = 'cast';
    this.phase = 'idle';
    this.actionCd = rand(2.6, 3.4);
    const types = ['slime', 'mushroom'];
    const spots = [-150, 150];
    for (let i = 0; i < 2; i++) {
      const t = pick(types);
      const x = clamp(this.x + spots[i] + rand(-30, 30), 80, MAPS[game.player.mapId].width - 80);
      const m = new Monster(t, x, 452, { rollElite: false });
      m.minion = true;
      game.monsters.push(m);
      game.addSparkle(x, 452 - 30, '#b6ffc0', 14);
      if (game.fxBossSummon) game.fxBossSummon(this, x, 452, '#8aa64a');
    }
    game.addFloat(this.x, this.y - this.h - 20, '미니언 소환!', '#c8ffb0', 14);
    Sound.play('bosscast');
  }

  land(game) {
    const map = MAPS[game.player.mapId];
    const wasAir = !this.onGround;
    if (this.vy >= 0) {
      const plats = this.isBoss ? map.platforms.filter(p => p.ground) : map.platforms;
      for (const p of plats) {
        if (this.y >= p.y && this.y - this.vy * 0.016 <= p.y + 6 &&
            this.x + this.w / 2 > p.x && this.x - this.w / 2 < p.x + p.w) {
          if (this.y > p.y && this.y < p.y + Math.max(20, this.vy * 0.02 + 12)) {
            this.y = p.y;
            this.vy = 0;
            this.onGround = true;
            if (wasAir) this.landK = 1;
            return;
          }
        }
      }
    }
    if (this.y >= map.groundY) {
      this.y = map.groundY;
      this.vy = 0;
      this.onGround = true;
      if (wasAir) this.landK = 1;
    }
    else if (this.y < map.groundY - 2) this.onGround = false;
  }

  /* ============================================================
     v40 — 상태이상
     ============================================================ */
  /** 상태이상을 건다. 보스는 지속시간·피해가 절반(내성). */
  applyStatus(kind, dur, game, src) {
    const meta = STATUS_KINDS[kind];
    if (!meta || this.state === 'dead') return false;
    /* 진정·공명 대기 중인 보스는 흐름을 깨지 않게 걸지 않는다 */
    if (this.isBoss && (this.state === 'calm' || this.state === 'resonate')) return false;
    const s = this.status;
    const bossK = this.isBoss ? 0.5 : 1;
    const d = Math.max(0.1, (Number(dur) || meta.dur) * bossK);
    if (kind === 'stun') s.stun = Math.max(s.stun, d);
    else if (kind === 'slow') s.slow = Math.max(s.slow, d);
    else if (kind === 'freeze') s.freeze = Math.max(s.freeze, d);
    else if (kind === 'defdown') s.defdown = Math.max(s.defdown, d);
    else if (kind === 'burn') {
      s.burn = Math.max(s.burn, d);
      if (s.burnTick <= 0) s.burnTick = 0.12;
      this.burnDmg = Math.max(1, Math.round(((src && src.atk) || 10) * 0.20 * bossK));
    } else if (kind === 'bleed') {
      s.bleed = Math.max(s.bleed, d);
      if (s.bleedTick <= 0) s.bleedTick = 0.12;
      this.bleedDmg = Math.max(1, Math.round(((src && src.atk) || 10) * 0.16 * bossK));
    }
    this.refreshSlow();
    if (game) {
      const col = meta.color;
      if (kind === 'freeze') {
        game.addEffect({ type: 'freezeBurst', x: this.x, y: this.y - this.h * 0.5, life: 0.55, maxLife: 0.55, r: this.w * 0.7, color: col });
      } else if (kind === 'burn') {
        for (let i = 0; i < 5; i++) {
          game.addEffect({
            type: 'spark', x: this.x + rand(-this.w * 0.3, this.w * 0.3), y: this.y - rand(6, this.h),
            vx: rand(-30, 30), vy: rand(-90, -30), life: rand(0.24, 0.4), maxLife: 0.4, color: '#ff9a3a', len: 8
          });
        }
      } else if (kind === 'stun') {
        game.addEffect({ type: 'stunStars', x: this.x, y: this.y - this.h - 6, life: 1.2, maxLife: 1.2, color: col });
      }
      game.addFloat(this.x, this.y - this.h - 8, meta.short, col, 11);
    }
    return true;
  }

  refreshSlow() {
    let mul = 1;
    if (this.status.slow > 0) mul = Math.min(mul, STATUS_KINDS.slow.mul);
    if (this.status.freeze > 0) mul = Math.min(mul, STATUS_KINDS.freeze.mul);
    this.status.slowMul = mul;
  }

  /** 남은 상태이상 목록 — 머리 위 아이콘·멀티 스냅샷에 쓴다 */
  activeStatuses() {
    const out = [];
    const s = this.status;
    for (const k of ['stun', 'freeze', 'burn', 'bleed', 'slow', 'defdown']) {
      if (s[k] > 0) out.push({ kind: k, left: s[k] });
    }
    return out;
  }

  /** 지속 피해 — 방어력·콤보를 타지 않는 고정 피해 */
  applyDot(dmg, game, color) {
    if (this.state === 'dead' || dmg <= 0) return;
    if (this.isBoss && (this.state === 'calm' || this.calmReady)) return;
    this.hp -= dmg;
    if (game) game.addDamage(this.x + rand(-6, 6), this.y - this.h - 4, dmg, false, color);
    if (this.hp <= 0) {
      this.hp = 0;
      if (!this.netRemote && game) this.die(game);
    }
  }

  tickStatus(dt, game) {
    const s = this.status;
    this.statusFx += dt;
    let changed = false;
    if (s.stun > 0) { s.stun = Math.max(0, s.stun - dt); changed = true; }
    if (s.slow > 0) { s.slow = Math.max(0, s.slow - dt); changed = true; }
    if (s.freeze > 0) { s.freeze = Math.max(0, s.freeze - dt); changed = true; }
    if (s.defdown > 0) { s.defdown = Math.max(0, s.defdown - dt); changed = true; }
    if (changed) this.refreshSlow();

    if (s.burn > 0) {
      s.burn = Math.max(0, s.burn - dt);
      s.burnTick -= dt;
      if (s.burnTick <= 0) {
        s.burnTick = STATUS_DOT_GAP;
        this.applyDot(this.burnDmg || 2, game, '#ff9a3a');
      }
    }
    if (s.bleed > 0) {
      s.bleed = Math.max(0, s.bleed - dt);
      s.bleedTick -= dt;
      if (s.bleedTick <= 0) {
        s.bleedTick = STATUS_DOT_GAP;
        this.applyDot(this.bleedDmg || 2, game, '#ff5a6a');
      }
    }
    /* 불꽃·핏방울이 주기적으로 튀도록 */
    if (game && (s.burn > 0 || s.bleed > 0) && Math.random() < dt * 6) {
      game.addEffect({
        type: 'spark', x: this.x + rand(-this.w * 0.32, this.w * 0.32), y: this.y - rand(4, this.h * 0.9),
        vx: rand(-24, 24), vy: rand(-110, -40), life: rand(0.2, 0.36), maxLife: 0.36,
        color: s.burn > 0 ? '#ff9a3a' : '#ff5a6a', len: 7
      });
    }
  }

  takeDamage(dmg, fromX, kind, crit, game, opts) {
    if (this.state === 'dead') return;
    /* 3단계 — 최종 결전: 2·3페이즈에는 피해가 통하지 않는다 */
    if (this.finalRaid && (!game || !game.raid || game.raid.phase >= 2)) return;
    opts = opts || {};
    /* 검수 반영 — HP 임계값에 닿으면 마지막 타격 대신 기타 선율(E)로 마무리한다 */
    if (this.isBoss && (this.state === 'calm' || this.calmReady)) return;
    /* 3-2단계 — 남이 시뮬레이션하는 몬스터: 타격감은 내 화면에서,
       실제 HP·처치는 그 맵을 맡은 사람이 확정한다 */
    const ghost = !!(typeof Net !== 'undefined' && Net.active && this.netRemote);
    if (ghost) Net.forwardHit(this, dmg, fromX, kind, crit, opts);
    /* v40 — 콤보 보너스(피해) · 방어 붕괴(받는 피해 증가)를 실제 계산에 반영 */
    if (game && game.player) {
      let mulK = 1;
      if (typeof game.comboDamageMul === 'function') mulK *= game.comboDamageMul();
      if (this.status.defdown > 0) mulK *= 1 + (STATUS_KINDS.defdown.amp || 0.3);
      if (mulK !== 1) dmg = Math.max(1, Math.round(dmg * mulK));
    }
    const knock = opts.knock || 1;
    const step = opts.step || 1;
    const wasResonating = this.state === 'resonate';
    this.hp -= dmg;
    if (this.isBoss && !this.calmReady && this.hp <= this.maxHp * this.calmRatio) {
      if (ghost) this.hp = Math.max(1, Math.ceil(this.maxHp * this.calmRatio));
      else this.enterCalm(game);
      return;
    }
    /* 공명 창(state 'resonate')은 맞아도 유지 — E 를 기다리는 시간을 빼앗지 않는다 */
    this.state = (wasResonating ? 'resonate' : (this.isBoss ? 'walk' : 'hurt'));
    this.hurtTimer = this.isBoss ? 0.12 : 0.26;
    const kb = (kind === 'skill' ? 220 : 150) * knock;
    this.vx = (fromX < this.x ? 1 : -1) * kb * (this.isBoss ? 0.18 : 1);
    if (!this.isBoss) {
      this.vy = -120 * (step === 3 ? 1.5 : 1);
      this.onGround = false;
    }
    game.addDamage(this.x, this.y - this.h - 14, dmg, crit,
      crit ? '#ffd84a' : (step === 3 ? '#ffe36a' : '#ff9a1e'));
    const attr = opts.attr || 'physical';
    game.addHitSpark(this.x, this.y - this.h / 2, kind === 'skill' || step === 3, attr);
    if ((kind === 'skill' || step === 3) && typeof game.addImpact === 'function') {
      game.addImpact(this.x, this.y, attr, kind === 'skill' || step === 3);
    }
    /* v45 — 스킬·3타 적중의 짧은 히트스톱 (잡몹은 조금 더, 보스는 가벼게) */
    if ((kind === 'skill' || step === 3) && typeof game.hitStopFx === 'function') {
      game.hitStopFx(this.isBoss ? 22 : 30, 0, false);
    }
    if (crit) {
      game.addEffect({ type: 'critburst', x: this.x, y: this.y - this.h / 2, life: 0.46, maxLife: 0.46, big: true });
      game.critFlash = Math.max(game.critFlash || 0, 0.14);
      Sound.play('crit');
    } else {
      Sound.play(step === 3 ? 'hit3' : 'hit');
    }
    /* v40 — 적중하면 연속 콤보가 쌓인다 */
    if (game && typeof game.registerCombo === 'function') game.registerCombo(1, this);
    /* v40 — 직업 스킬의 상태이상 */
    if (opts.inflict && opts.inflict.kind) {
      this.applyStatus(opts.inflict.kind, opts.inflict.dur, game, game && game.player);
    }
    if (this.hp <= 0) {
      this.hp = 0;
      /* 유령 몬스터의 처치는 방장이 'kill'로 알려 준다 (여기서 죽이면 보상이 두 번 들어간다) */
      if (!ghost) this.die(game);
    }
    /* 3단계 — 1페이즈 끝: HP 60%에서 반드시 멈추고 되감기로 넘어간다 */
    if (this.finalRaid && this.hp <= Math.ceil(this.maxHp * 0.60)) {
      this.hp = Math.ceil(this.maxHp * 0.60);
      if (game && typeof game.enterRaidPhase2 === 'function') game.enterRaidPhase2();
    }
  }

  /** 진정 대기 상태로 전환 — 공격 정지 + 안내 + 연주 대기 */
  enterCalm(game) {
    if (this.calmReady) return false;
    this.calmReady = true;
    this.calmTimer = 0.01;
    this.state = 'calm';
    this.pose = 'crouch';
    this.vx = 0;
    this.hp = Math.max(1, Math.ceil(this.maxHp * this.calmRatio));
    if (game) {
      const meta = (typeof Story !== 'undefined' && Story.bossCalm) ? Story.bossCalm(this.type) : null;
      const msg = meta ? meta.prompt : '기타 선율로 잠을 청해 보세요';
      if (typeof UI !== 'undefined') UI.toast(msg, meta ? meta.color : '#ffe06a');
      if (typeof Sound !== 'undefined') Sound.play('bosswarn');
      if (typeof game.addFloat === 'function') {
        game.addFloat(this.x, this.y - this.h - 30, '♪ E', meta ? meta.color : '#ffe06a', 18);
      }
      game.hazards = [];   // 보스가 멈추면 지진 파동·장판도 함께 멈춘다
    }
    return true;
  }

  die(game) {
    this.state = 'dead';
    this.deadTimer = 0;
    this.vx = 0;
    /* 3-2단계 — 내가 맡은 맵의 몬스터라면 방 사람들에게 처치를 알린다 */
    if (typeof Net !== 'undefined' && Net.active) Net.shareKill(this);
    if (this.isBoss) game.onBossKilled(this);
    else game.onMonsterKilled(this);
  }
}

/* ============================================================
   은동이 — 강아지 파트너 펫
     · 주인을 부드럽게 따라다니며 포탈·점프에도 합류
     · 떨어진 메소/전리품/음표 조각을 달려가 자동으로 물어 온다
     · Q: "멍!" 음파 짖기 — 주변 몬스터를 밀쳐내고 소량 대미지
   ============================================================ */
class Pet {
  constructor() {
    this.name = '은동이';
    this.x = 0;
    this.y = 452;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.onGround = true;
    this.anim = 0;
    this.walkPhase = 0;
    this.state = 'follow';   // 'follow' | 'fetch'
    this.target = null;
    this.barkTimer = 0;
    this.barkCd = 0;
    this.jumpCd = 0;
    this.happy = 0;
    this.ready = false;
  }

  placeNear(game) {
    const p = game.player;
    this.x = clamp(p.x - p.facing * 40, 26, MAPS[p.mapId].width - 26);
    this.y = p.y;
    this.vx = 0; this.vy = 0;
    this.onGround = true;
    this.state = 'follow';
    this.target = null;
    this.ready = true;
  }

  get barkReady() { return this.barkCd <= 0; }

  update(dt, game) {
    this.anim += dt;
    this.barkCd = Math.max(0, this.barkCd - dt);
    this.barkTimer = Math.max(0, this.barkTimer - dt);
    this.jumpCd = Math.max(0, this.jumpCd - dt);
    this.happy = Math.max(0, this.happy - dt);

    const p = game.player;
    if (!p) return;
    if (!this.ready) this.placeNear(game);
    if (p.dead) { this.vx = 0; return; }

    const map = MAPS[p.mapId];

    /* 너무 멀어지면 포탈/계단 등 — 플레이어 옆으로 합류 */
    if (Math.abs(this.x - p.x) > 560 || Math.abs(this.y - p.y) > 240) {
      if (game.transition) { this.placeNear(game); return; }
      const oldX = this.x, oldY = this.y;
      this.placeNear(game);
      game.addSparkle(oldX, oldY - 14, '#ffe9a6', 8);
      game.addSparkle(this.x, this.y - 14, '#ffe9a6', 8);
    }

    /* 자동 회수 대상 찾기 */
    if (this.state === 'fetch' && (!this.target || !game.drops.includes(this.target))) {
      this.target = null;
      this.state = 'follow';
    }
    if (this.state === 'follow') {
      let best = null, bestD = 300;
      for (const d of game.drops) {
        if (d.life <= 0) continue;
        const dx = d.x - this.x, dy = d.y - this.y;
        if (Math.abs(dy) > 150) continue;
        const dist = Math.hypot(dx, dy);
        if (dist < bestD) { bestD = dist; best = d; }
      }
      if (best) { this.target = best; this.state = 'fetch'; }
    }

    let wantX;
    let speed = 300;
    if (this.state === 'fetch' && this.target) {
      const d = this.target;
      wantX = d.x;
      const dx = d.x - this.x, dy = d.y - this.y;
      if (Math.hypot(dx, dy) < 26) {
        game.collectByPet(d);
        this.target = null;
        this.state = 'follow';
        this.happy = 0.6;
        this.facing = dx >= 0 ? 1 : -1;
        return;
      }
      speed = 336;
      if (dy < -34 && this.onGround && this.jumpCd <= 0 && Math.abs(dx) < 90) {
        this.vy = -560; this.onGround = false; this.jumpCd = 0.45;
      }
    } else {
      wantX = clamp(p.x - p.facing * 38, 24, map.width - 24);
      const dx = wantX - this.x;
      if (Math.abs(dx) < 8) { wantX = this.x; speed = 0; }
      else if (Math.abs(dx) < 42) speed = 190;
      if (p.y < this.y - 34 && this.onGround && this.jumpCd <= 0 && Math.abs(p.x - this.x) < 76) {
        this.vy = -565; this.onGround = false; this.jumpCd = 0.4;
      }
    }

    if (speed > 0) {
      const dx = wantX - this.x;
      this.facing = dx >= 0 ? 1 : -1;
      this.vx = approach(this.vx, this.facing * speed, 1500 * dt);
    } else {
      this.vx = approach(this.vx, 0, 2200 * dt);
    }
    if (Math.abs(this.vx) > 6) this.walkPhase += Math.abs(this.vx) * dt * 0.06;

    /* 물리 */
    if (!this.onGround) this.vy = Math.min(this.vy + GRAV * dt, MAX_FALL);
    else this.vy = 0;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.land(game);
    this.x = clamp(this.x, 20, map.width - 20);
    if (this.y > map.groundY + 120) this.placeNear(game);
  }

  land(game) {
    const map = MAPS[game.player.mapId];
    if (this.vy >= 0) {
      for (const pl of map.platforms) {
        if (this.y >= pl.y && this.y - this.vy * 0.016 <= pl.y + 6 &&
            this.x + 8 > pl.x && this.x - 8 < pl.x + pl.w) {
          if (this.y > pl.y && this.y < pl.y + Math.max(18, this.vy * 0.02 + 12)) {
            this.y = pl.y;
            this.vy = 0;
            this.onGround = true;
            return;
          }
        }
      }
    }
    if (this.y >= map.groundY) {
      this.y = map.groundY;
      this.vy = 0;
      this.onGround = true;
    } else if (this.y < map.groundY - 2) {
      this.onGround = false;
    }
  }

  /** Q — "멍!" 음파 짖기 */
  bark(game) {
    const p = game.player;
    if (!p || p.dead) return false;
    if (this.barkCd > 0) {
      UI.toast(`은동이가 숨을 고르는 중 · ${this.barkCd.toFixed(1)}초`, '#ffd9a0');
      Sound.play('deny');
      return false;
    }
    if (!this.ready) this.placeNear(game);
    this.barkCd = 6.5;
    this.barkTimer = 0.5;
    this.happy = 0.7;
    this.facing = p.facing;
    Sound.play('bark');
    game.addFloat(this.x, this.y - 62, '멍!', '#ffe9a6', 17);
    game.addEffect({
      type: 'bark', x: this.x + this.facing * 8, y: this.y - Art.petBarkLift(),
      life: 0.52, maxLife: 0.52, facing: this.facing
    });
    /* 메아리 — 한 박자 늦게 퍼지는 2차 음파 링 */
    game.addEffect({
      type: 'bark', x: this.x + this.facing * 8, y: this.y - Art.petBarkLift(),
      life: 0.44, maxLife: 0.44, facing: this.facing, delay: 0.09, echo: true
    });
    /* 음파 스파크 */
    for (let i = 0; i < 8; i++) {
      const ang = -0.8 + i * 0.23;
      game.addEffect({
        type: 'spark', x: this.x + this.facing * 10, y: this.y - Art.petBarkLift(),
        vx: this.facing * Math.cos(ang) * rand(80, 190), vy: Math.sin(ang) * rand(60, 150),
        life: rand(0.22, 0.4), maxLife: 0.4, color: i % 2 ? '#fffbe6' : '#ffd06a', len: 7
      });
    }
    const radius = 158;
    const cy = this.y - 15;
    let hitAny = false;
    for (const m of game.monsters) {
      if (m.state === 'dead') continue;
      const d = Math.hypot(m.x - this.x, (m.y - m.h / 2) - cy);
      if (d <= radius) {
        const dmg = Math.max(1, Math.round(p.atk * 0.55));
        m.takeDamage(dmg, this.x, 'basic', false, game, { knock: 2.8, step: 1, attr: 'physical' });
        if (!m.isBoss) m.vy = Math.min(m.vy, -150);
        if (typeof game.addEffect === 'function') {
          /* 맞은 적 위의 작은 별 반짝임 */
          game.addEffect({ type: 'shockRing', x: m.x, y: m.y - m.h / 2, life: 0.32, maxLife: 0.32, r: 16, color: '#ffe06a', thin: true });
        }
        hitAny = true;
      }
    }
    if (hitAny) {
      Sound.play('barkhit');
      game.shake(3);
    }
    return true;
  }
}

class Drop {
  constructor(kind, x, y, amount, itemId) {
    this.kind = kind;
    this.x = x; this.y = y;
    this.vx = rand(-90, 90);
    this.vy = rand(-330, -200);
    this.amount = amount || 0;
    this.itemId = itemId || null;
    this.life = 22;
    this.seed = Math.random() * 6.28;
    this.grounded = false;
  }
  update(dt, game) {
    this.life -= dt;
    if (!this.grounded) {
      this.vy += 1400 * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (this.vy > 0 && this.y >= MAPS[game.player.mapId].groundY) {
        this.y = MAPS[game.player.mapId].groundY;
        this.vy = -this.vy * 0.32;
        this.vx *= 0.6;
        if (Math.abs(this.vy) < 60) { this.vy = 0; this.grounded = true; }
      }
    }
    const p = game.player;
    const dx = p.x - this.x, dy = (p.y - 20) - this.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 115) {
      this.x += (dx / d) * 260 * dt;
      this.y += (dy / d) * 260 * dt;
      this.grounded = true;
      this.vy = 0;
    }
  }
}
