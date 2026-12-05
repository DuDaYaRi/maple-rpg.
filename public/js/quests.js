'use strict';

/* ============================================================
   단풍 RPG — 데이터 기반 서브 퀘스트
   ============================================================ */
const QUESTS = [
  /* ---------------- 마을 초반 의뢰 (1~5장 공통) ---------------- */
  {
    id: 'hill_patrol', giver: '마리', title: '언덕 순찰',
    desc: '초록버섯의 언덕 길목을 막는 몬스터를 정리해 주세요.',
    steps: [
      { kind: 'kill', target: 'slime', need: 5, text: '초록 슬라임 5마리 처치하기' },
      { kind: 'kill', target: 'mushroom', need: 3, text: '주황버섯 3마리 처치하기' }
    ],
    rewards: { meso: 140, exp: 70, mats: { herb: 2 } }, repeatable: true,
    requires: { story: 1 }
  },
  {
    id: 'herb_basket', giver: '덕팔', title: '약초 꾸러미',
    desc: '마을 곳곳의 약초를 모아 오면 장부에 적어 두겠네.',
    steps: [{ kind: 'gather', target: 'herb', need: 3, text: '약초 3개 채집하기' }],
    rewards: { meso: 100, exp: 50, mats: { maple_berry: 1 } }, repeatable: true,
    requires: { story: 1 }
  },
  {
    id: 'pond_first', giver: '마을 주민', title: '연못의 첫 손맛',
    desc: '낚시터에 물고기가 올라왔다네. 한두 마리 잡아 보게.',
    steps: [{ kind: 'fish', target: 'any', need: 2, text: '물고기 2마리 낚기' }],
    rewards: { meso: 120, exp: 60, mats: { herb: 1 } }, repeatable: true,
    requires: { story: 1 }
  },
  {
    id: 'warm_meal', giver: '마리', title: '따뜻한 한 끼',
    desc: '버섯 스튜 한 솥이면 마을의 저녁이 든든해집니다.',
    steps: [{ kind: 'craft', target: 'mushroom_stew', need: 1, text: '버섯 스튜 1개 제작하기' }],
    rewards: { meso: 150, exp: 80, mats: { mush_cap: 2 } }, repeatable: true,
    requires: { story: 1 }
  },
  {
    id: 'coast_survey', giver: '마리', title: '안개 해안 조사',
    desc: '해안에 깔린 안개가 어디서 오는지 조가비로 살펴봐 주세요.',
    steps: [
      { kind: 'talk', target: 'healer', need: 1, text: '마리에게 안개 소식 전하기' },
      { kind: 'visit', target: 'coast', need: 1, text: '안개 단풍 해안에 도착하기' },
      { kind: 'gather', target: 'fog_shell', need: 2, text: '안개 조가비 2개 채집하기' }
    ],
    rewards: { meso: 180, exp: 90, mats: { sea_glass: 1 } }, repeatable: false,
    requires: { story: 5 }
  },
  {
    id: 'drift_recovery', giver: '덕팔', title: '표류물 회수',
    desc: '파도가 밀어 올린 악보와 바다 유리를 찾아 오래된 노래를 맞춰 봅시다.',
    steps: [
      { kind: 'gather', target: 'drift_score', need: 1, text: '표류 악보 1장 찾기' },
      { kind: 'gather', target: 'sea_glass', need: 2, text: '바다 유리 2개 모으기' }
    ],
    rewards: { meso: 260, exp: 150, mats: { ghost_coin: 1 } }, repeatable: false,
    requires: { story: 5, quests: ['coast_survey'] }
  },
  {
    id: 'luca_pact', giver: '마을 주민', title: '루카의 뱃노래',
    desc: '난파선의 선장에게 다가가, 오래된 노래로 안개를 걷어 주세요.',
    steps: [{ kind: 'boss', target: 'boss3', need: 1, text: '유령 선장 루카 진정시키기' }],
    rewards: { meso: 520, exp: 420, mats: { ghost_coin: 2 }, items: { captain_hat: 1 } }, repeatable: false,
    requires: { story: 5, quests: ['drift_recovery'] }
  },
  {
    id: 'coast_patrol', giver: '마리', title: '안개 속 순찰',
    desc: '해안 생물들이 길을 막지 않도록 주변을 살펴 주세요.',
    steps: [
      { kind: 'kill', target: 'mist_crab', need: 4, text: '안개 소라게 4마리 처치하기' },
      { kind: 'kill', target: 'wraith_sailor', need: 2, text: '망령 선원 2명 처치하기' }
    ],
    rewards: { meso: 210, exp: 110, mats: { fog_shell: 2 } }, repeatable: true,
    requires: { story: 5 }
  },
  {
    id: 'shore_gather', giver: '덕팔', title: '해변 재료 꾸러미',
    desc: '바닷가에 밀려온 유리 조각은 쓸모가 많다네.',
    steps: [{ kind: 'gather', target: 'sea_glass', need: 4, text: '바다 유리 4개 채집하기' }],
    rewards: { meso: 160, exp: 80, mats: { ghost_coin: 1 } }, repeatable: true,
    requires: { story: 5 }
  },
  {
    id: 'coast_fishing', giver: '마을 주민', title: '파도 끝 낚시',
    desc: '안개가 걷히기 전에도 물고기들은 부두 아래를 지납니다.',
    steps: [{ kind: 'fish', target: 'any', need: 3, text: '해안에서 물고기 3마리 낚기' }],
    rewards: { meso: 190, exp: 100, mats: { sea_glass: 2 } }, repeatable: true,
    requires: { story: 5 }
  },
  {
    id: 'harbor_craft', giver: '덕팔', title: '항구의 손재주',
    desc: '재료를 모아 쓸 만한 물건 하나를 만들어 보게.',
    steps: [{ kind: 'craft', target: 'any', need: 1, text: '제작대에서 물건 1개 만들기' }],
    rewards: { meso: 170, exp: 95, mats: { fog_shell: 2 } }, repeatable: true,
    requires: { story: 5 }
  },
  /* ---------------- 제7장 — 구름 너머의 시계탑 ---------------- */
  {
    id: 'cloud_patrol', giver: '마리', title: '구름 길 순찰',
    desc: '구름 위로 난 길에 정령과 기사들이 늘었어요. 지나가는 사람들이 다치지 않게 살펴봐 주세요.',
    steps: [
      { kind: 'kill', target: 'cloud_spirit', need: 5, text: '구름 정령 5마리 처치하기' },
      { kind: 'kill', target: 'sky_knight', need: 3, text: '하늘 기사 3명 처치하기' }
    ],
    rewards: { meso: 900, exp: 520, mats: { cloud_veil: 3 } }, repeatable: true,
    requires: { story: 7 }
  },
  {
    id: 'clock_survey', giver: '덕팔', title: '멈춘 초침 조사',
    desc: '시계탑 톱니가 아직 돌아간다니 신기하군. 태엽 톱니를 모아 오면 내가 살펴보지.',
    steps: [
      { kind: 'visit', target: 'clocktower', need: 1, text: '잊혀진 시계탑에 도착하기' },
      { kind: 'gather', target: 'gear_cog', need: 4, text: '태엽 톱니 4개 모으기' }
    ],
    rewards: { meso: 1100, exp: 650, mats: { time_shard: 1 } }, repeatable: false,
    requires: { story: 7, quests: ['cloud_patrol'] }
  },
  {
    id: 'chronos_raid', giver: '마을 주민', title: '시간의 수호자',
    desc: '성소 제단의 수호자는 싸우는 자가 아니라 노래하는 자를 기다린다네. 멈춘 시간에 선율로 답해 보게.',
    steps: [{ kind: 'boss', target: 'boss4', need: 1, text: '시간의 수호자 크로노스와 공명하기' }],
    rewards: { meso: 2400, exp: 1600, mats: { time_shard: 3, gear_cog: 3 } }, repeatable: true,
    requires: { story: 7, quests: ['clock_survey'] }
  },
  {
    id: 'captain_rematch', giver: '마을 주민', title: '잔잔한 재회',
    desc: '루카의 노래를 다시 들으러 난파선 갑판에 다녀오세요.',
    steps: [{ kind: 'boss', target: 'boss3', need: 1, text: '유령 선장 루카를 다시 진정시키기' }],
    rewards: { meso: 360, exp: 250, mats: { ghost_coin: 3 }, items: { tide_sword: 1 } }, repeatable: true,
    requires: { story: 5, quests: ['luca_pact'] }
  },
  /* ---------------- 4단계 — 확장 맵 현지 NPC의 지역 의뢰 (v13) ---------------- */
  {
    id: 'highland_starlight', giver: '별지기 소하', title: '고원에 내린 별빛',
    desc: '고원 흙에 스민 별빛을 조각으로 모아 오면, 아르카의 제단에 다시 밝혀 드릴 수 있어요.',
    steps: [
      { kind: 'gather', target: 'star_shard', need: 3, text: '별빛 조각 3개 모으기' },
      { kind: 'kill', target: 'star_sprite', need: 4, text: '별빛 정령 4마리 처치하기' }
    ],
    rewards: { meso: 620, exp: 380, mats: { star_shard: 2 } }, repeatable: true,
    requires: { story: 5 }
  },
  {
    id: 'coast_lantern', giver: '등대지기 노을', title: '꺼지지 않는 등불',
    desc: '안개가 짙은 밤에도 등대가 길을 밝히도록, 파도가 다듬은 유리와 조가비를 모아 주세요.',
    steps: [
      { kind: 'gather', target: 'sea_glass', need: 3, text: '바다 유리 3개 모으기' },
      { kind: 'gather', target: 'fog_shell', need: 3, text: '안개 조가비 3개 모으기' },
      { kind: 'kill', target: 'wraith_sailor', need: 3, text: '망령 선원 3명 달래기' }
    ],
    rewards: { meso: 760, exp: 440, mats: { sea_glass: 2, fog_shell: 2 }, items: { ring_star: 1 } }, repeatable: false,
    requires: { story: 5 }
  },
  {
    id: 'cloud_letters', giver: '하늘 우편배달부 하람', title: '구름 길의 마지막 편지',
    desc: '구름 길을 지키는 하늘 기사를 지나, 길에서 흩어진 편지 조각을 찾아 주세요.',
    steps: [
      { kind: 'kill', target: 'sky_knight', need: 4, text: '하늘 기사 4명 물리치기' },
      { kind: 'gather', target: 'cloud_veil', need: 3, text: '구름 베일 3장 모으기' }
    ],
    rewards: { meso: 1500, exp: 950, mats: { cloud_veil: 2 }, items: { cape_tide: 1 } }, repeatable: false,
    requires: { story: 7 }
  },
  /* ---------------- 2단계 — 신규 거점 의뢰 6개 (5~8장) ---------------- */
  {
    id: 'root_rescue', giver: '수로지기 단비', title: '잠긴 밭의 사람들',
    desc: '새벽에 아래 둑이 터졌어요. 사람부터 높은 둑으로 옮기고, 갈대 섬유로 물길을 엮어 주세요.',
    steps: [
      { kind: 'visit', target: 'root_village', need: 1, text: '잔뿌리골에 도착하기' },
      { kind: 'gather', target: 'reed_fiber', need: 3, text: '갈대 섬유 3개 모으기' }
    ],
    rewards: { meso: 320, exp: 210, mats: { reed_fiber: 2 } }, repeatable: false,
    requires: { story: 5 }
  },
  {
    id: 'root_sluice', giver: '수로지기 단비', title: '수문을 나누는 노래',
    desc: '골잠이가 본수로의 물을 독차지하고 있어요. 물빛의 낮은 박을 들려주어 양쪽 수문을 번갈아 열어 주세요.',
    steps: [{ kind: 'boss', target: 'boss_water', need: 1, text: '수문지기 골잠이 진정시키기' }],
    rewards: { meso: 780, exp: 520, mats: { reed_fiber: 3 } }, repeatable: false,
    requires: { story: 5, quests: ['root_rescue'] }
  },
  {
    id: 'tide_beacon', giver: '인양공 현복', title: '꺼진 유도등',
    desc: '부표 줄이 끊겨 표지가 암초 쪽으로 떠밀렸어요. 육지 유도등 세 개를 밝혀 들어오는 배에 경고해 주세요.',
    steps: [
      { kind: 'visit', target: 'tide_port', need: 1, text: '물때포구에 도착하기' },
      { kind: 'gather', target: 'tide_glass', need: 2, text: '물때 유리 2개 모으기' }
    ],
    rewards: { meso: 520, exp: 340, mats: { tide_glass: 2 } }, repeatable: false,
    requires: { story: 6 }
  },
  {
    id: 'tide_whale', giver: '선착장 관리인 순덕', title: '배가 돌아오는 쪽',
    desc: '출항은 멈췄어. 저 고래가 포구 불빛을 확인하고 몸을 돌리게, 뱃노래로 신호를 보내 줘.',
    steps: [{ kind: 'boss', target: 'boss_whale', need: 1, text: '안개고래 등불등 진정시키기' }],
    rewards: { meso: 980, exp: 700, mats: { tide_glass: 3 }, items: { tag_return: 1 } }, repeatable: false,
    requires: { story: 6, quests: ['tide_beacon'] }
  },
  {
    id: 'mail_letters', giver: '반송 담당 이솔', title: '폭풍에 날린 봉투',
    desc: '우편함 뚜껑이 뜯겨 봉투가 전부 날아갔어요. 아래쪽에서 받아 젖은 종이를 펴 주세요.',
    steps: [
      { kind: 'visit', target: 'mail_stop', need: 1, text: '바람우편정거장에 도착하기' },
      { kind: 'gather', target: 'envelope_paper', need: 3, text: '봉투 종이 3장 모으기' }
    ],
    rewards: { meso: 900, exp: 620, mats: { envelope_paper: 2 } }, repeatable: false,
    requires: { story: 7 }
  },
  {
    id: 'mail_post', giver: '반송 담당 이솔', title: '한 통씩 돌려보내기',
    desc: '호롱이 밀린 우편을 한꺼번에 띄우려 해요. 출발 박과 돌아오는 박을 이어 반송함에 한 통씩 넣어 주세요.',
    steps: [{ kind: 'boss', target: 'boss_mail', need: 1, text: '봉투지기 호롱 진정시키기' }],
    rewards: { meso: 1200, exp: 860, mats: { envelope_paper: 3 }, items: { ring_return: 1 } }, repeatable: false,
    requires: { story: 7, quests: ['mail_letters'] }
  },
  {
    id: 'clock_gears', giver: '태엽장이 도담', title: '멈춘 초침의 톱니',
    desc: '탑을 걷는 인형과 수호병에게서 떨어진 톱니를 모아 초침을 다시 맞춰 봅시다.',
    steps: [
      { kind: 'gather', target: 'gear_cog', need: 5, text: '태엽 톱니 5개 모으기' },
      { kind: 'kill', target: 'clock_guard', need: 3, text: '시계탑 수호병 3기 물리치기' }
    ],
    rewards: { meso: 1900, exp: 1200, mats: { time_shard: 2 }, items: { star_crown: 1 } }, repeatable: false,
    requires: { story: 7 }
  }
];

function defaultQuestState() { return { active: [], completed: {} }; }

function normalizeQuestState(raw) {
  const out = defaultQuestState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  if (Array.isArray(raw.active)) {
    for (const entry of raw.active) {
      if (!entry || typeof entry !== 'object' || !QUESTS.some(q => q.id === entry.id)) continue;
      if (out.active.some(a => a.id === entry.id) || out.active.length >= 3) continue;
      const q = QUESTS.find(x => x.id === entry.id);
      const index = Math.max(0, Math.min(q.steps.length - 1, Math.floor(Number(entry.index) || 0)));
      const progress = Math.max(0, Math.min(q.steps[index].need, Math.floor(Number(entry.progress) || 0)));
      out.active.push({ id: q.id, index, progress });
    }
  }
  if (raw.completed && typeof raw.completed === 'object' && !Array.isArray(raw.completed)) {
    for (const id of Object.keys(raw.completed)) {
      if (!QUESTS.some(q => q.id === id)) continue;
      const n = Math.floor(Number(raw.completed[id]));
      if (n > 0) out.completed[id] = Math.min(999999, n);
    }
  }
  return out;
}

const QuestSystem = {
  normalize: normalizeQuestState,
  state() {
    const p = typeof Game !== 'undefined' && Game.player;
    if (!p) return defaultQuestState();
    p.quests = normalizeQuestState(p.quests);
    return p.quests;
  },
  quest(id) { return QUESTS.find(q => q.id === id) || null; },
  requirementsMet(q, state) {
    const req = q.requires || {};
    const p = typeof Game !== 'undefined' && Game.player;
    const st = state || this.state();
    if (req.story && (!p || !p.story || p.story.ch < req.story)) return false;
    for (const id of (req.quests || [])) if (!(st.completed[id] > 0)) return false;
    return true;
  },
  status(q) {
    const st = this.state();
    const active = st.active.find(a => a.id === q.id);
    if (active) return { id: 'active', label: '진행 중', entry: active };
    if (!q.repeatable && st.completed[q.id]) return { id: 'complete', label: '완료' };
    if (!this.requirementsMet(q, st)) return { id: 'locked', label: '잠김' };
    if (st.active.length >= 3) return { id: 'full', label: '수락 불가' };
    return { id: 'available', label: st.completed[q.id] ? '반복 수락 가능' : '수락 가능' };
  },
  accept(id) {
    const q = this.quest(id);
    if (!q) return false;
    const st = this.state();
    if (st.active.some(a => a.id === id) || st.active.length >= 3 || !this.requirementsMet(q, st) || (!q.repeatable && st.completed[id])) return false;
    st.active.push({ id, index: 0, progress: 0 });
    this.changed('의뢰를 받았습니다');
    return true;
  },
  event(kind, target, amount) {
    const st = this.state();
    let changed = false;
    const n = Math.max(1, Math.floor(Number(amount) || 1));
    for (const active of st.active) {
      const q = this.quest(active.id);
      const step = q && q.steps[active.index];
      if (!step || step.kind !== kind || (step.target !== 'any' && step.target !== target)) continue;
      active.progress = Math.min(step.need, active.progress + n);
      changed = true;
      if (active.progress >= step.need && active.index < q.steps.length - 1) {
        active.index++;
        active.progress = 0;
      }
    }
    if (changed) this.changed();
    return changed;
  },
  canClaim(q) {
    const a = this.state().active.find(x => x.id === q.id);
    return !!a && a.index === q.steps.length - 1 && a.progress >= q.steps[a.index].need;
  },
  claim(id) {
    const q = this.quest(id);
    if (!q || !this.canClaim(q)) return false;
    const st = this.state();
    const index = st.active.findIndex(a => a.id === id);
    if (index < 0) return false;
    st.active.splice(index, 1);
    st.completed[id] = (st.completed[id] || 0) + 1;
    const p = Game.player;
    const reward = q.rewards || {};
    p.meso += reward.meso || 0;
    if (reward.exp) p.gainExp(reward.exp, Game);
    for (const key of Object.keys(reward.mats || {})) p.addMat(key, reward.mats[key]);
    for (const key of Object.keys(reward.items || {})) p.addItem(key, reward.items[key]);
    this.changed(`${q.title} 완료 · 보상을 받았습니다`);
    return true;
  },
  trackerSummary() {
    const st = this.state();
    if (!st.active.length) return '';
    const active = st.active[0];
    const q = this.quest(active.id);
    if (!q) return '';
    if (this.canClaim(q)) return `의뢰 · ${q.title} (보상 수령 가능)`;
    const step = q.steps[active.index];
    return `의뢰 · ${q.title} ${active.progress}/${step.need}`;
  },
  changed(message) {
    if (message && typeof UI !== 'undefined') UI.toast(message, '#ffe9a6');
    if (typeof UI !== 'undefined') {
      if (UI.panel === 'quests') UI.renderQuests();
      if (typeof UI.refresh === 'function') UI.refresh();
    }
    if (typeof Game !== 'undefined' && Game.player && typeof Game.saveGame === 'function') Game.saveGame();
  }
};
