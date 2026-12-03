'use strict';

/* ============================================================
   단풍 RPG — 4장 통합 스토리 「은동이와 단풍마을의 멜로디」
     · 모닥불 · 멜로디 조각 · 챕터/목표 진행 상태
     · docs/story-script-reviewed.md (검수 반영본 v2) 대사·연출 반영
     · 세이브 v4 의 story 필드로 저장된다 (v1~v3 세이브는 자동 병합)
   ============================================================ */

const MELODY_PIECES = {
  ember: { name: '불씨의 멜로디', short: '불씨', color: '#ffb45a' },
  water: { name: '물빛 음표', short: '물빛', color: '#8fd8ff' },
  lullaby: { name: '버섯 숲의 자장가', short: '자장가', color: '#c8a8ff' },
  chorus: { name: '마을의 합주', short: '합주', color: '#ffe06a' }
};

/* 모닥불 내레이션 — 에필로그(엔딩 후) 변형 4종 · 55~65자 */
const CAMPFIRE_ENDING_LINES = {
  base: '모닥불이 환하게 타오릅니다. 은동이가 발치에 누워 꼬리를 천천히 흔들어요. 오늘도 단풍마을은 노래하고 있습니다.',
  morning: '아침이 와 불씨가 잦아듭니다. 은동이가 재 냄새를 맡고, 작은 소리로 짖어요. 오늘도 천천히 시작하면 됩니다.',
  night: '밤이 깊어도 모닥불 곁엔 온기가 남아 있습니다. 은동이가 먼저 자리를 잡았네요. 오늘은 서두르지 않아도 됩니다.',
  highland: '별빛이 모닥불 불꽃에 섞여 듭니다. 은동이의 발끝이 아직 별가루로 반짝이네요. 오늘은 조금 먼 곳까지 다녀왔습니다.'
};

/* NPC 반응 — 에필로그(엔딩 후) 분기 · 40~60자 */
const NPC_ENDING_LINES = {
  healer: {
    main: '멜로디가 완성되었네요. 마을이 이렇게 포근했던가요?',
    repeat: '오늘은 어떤 노래를 들려주실 건가요? 아니면 그냥 쉬셔도 돼요.',
    job: '이제 다른 길을 배울 만큼 익숙해지셨네요. 어떤 길을 걸어 볼까요?',
    enhance: '무기가 조금 무거워 보여요. 덕팔 씨에게 맡겨 보시면 좋을 텐데.'
  },
  shop: {
    main: '허허, 이 노래는 오래 들어도 좋구먼!',
    repeat: '장부 빈칸이 아직 많아. 고원 쪽도 가 봐. 거기 정령들은 성격이 세서 탈이지.',
    ledger: '자, 이 장부 이제 네가 채워. 만난 것들은 여기 남을 테니까.',
    enhance: '강화는 담금질이야. 실패해도 부러지진 않으니 편하게 와.'
  }
};

const STORY_CHAPTERS = [
  {
    n: 1,
    title: '모닥불에 불을 붙이며',
    ribbon: '모닥불',
    where: '단풍마을',
    /* 1-1 · 첫 방문 62자 */
    campfire: '재가 식은 모닥불 위로 은동이가 코를 킁킁댑니다. 불씨 하나만 살리면, 마을의 멜로디가 다시 시작될지도 몰라요.',
    /* 1-1 · 반복 61자 */
    campfireRepeat: '아직 불은 꺼져 있습니다. 장작은 말라 있고, 은동이가 옆에서 꼬리를 천천히 흔들어요. 오늘은 뭘 해 볼까요.',
    /* 1-1 · 불씨가 살아난 뒤 63자 */
    campfireLit: '불씨는 꺼지지 않을 만큼 살아났습니다. 아직은 작아요. 불 곁에 사람이 모여야 마을의 노래도 다시 밝아질 거예요.',
    hint: '마리와 덕팔에게 인사하고, 마을의 온기를 되찾아 보세요.',
    goals: [
      { id: 'greet', text: '마리·덕팔과 인사하기', need: 2, get: (s) => Object.keys(s.greet || {}).length },
      { id: 'hunt', text: '초록버섯의 언덕에서 3마리 사냥', need: 3, get: (s) => s.hunt || 0 },
      { id: 'deliver', text: '버섯 스튜를 만들어 주민에게 배달', need: 1, get: (s) => s.deliver || 0 }
    ],
    npc: {
      healer: '불씨가 살아났네요. 다친 데는 없으세요? 손부터 살펴볼게요. 오늘은 아무것도 안 하셔도 돼요.',
      shop: '방금 잡은 거 봤어. 버섯 갓이랑 약초는 있나? 솥에 넣으면 버섯 스튜가 딱이지.'
    },
    piece: 'ember',
    clearTitle: '제1장 클리어',
    clearLine1: '모닥불이 활활 타오릅니다. 마을에 온기가 돌아왔어요.',
    clearLine2: '첫 번째 멜로디 조각 「불씨」를 되찾았습니다.'
  },
  {
    n: 2,
    title: '물가에 뜬 첫 번째 음표',
    ribbon: '물빛 음표',
    where: '단풍마을 낚시터',
    /* 2-1 · 65자 */
    campfire: '물 위에 악보 한 장이 떠내려왔다고 합니다. 부두에서 낚싯대로 건져 올려 보세요. 은동이도 꼬리를 세차게 흔들어요.',
    hint: '부두에서 F로 낚시해 잃어버린 악보를 건져 보세요.',
    goals: [
      { id: 'fish', text: '낚시터에서 잃어버린 악보 건지기', need: 1, get: (s) => s.fish || 0 },
      { id: 'play', text: '모닥불에서 멜로디 조각 연주하기', need: 1, get: (s) => s.play || 0 }
    ],
    npc: {
      healer: '종이가 젖었을까 걱정돼요. 천천히 건져 주세요. 오늘은 물이 잔잔하니 급하지 않아요.',
      shop: '낚싯대는 부두 끝에 있구먼. 찌가 흔들리면 당기는 거야. 손이 아직 기억하겠지.'
    },
    piece: 'water',
    clearTitle: '제2장 클리어',
    clearLine1: '악보의 멜로디를 퉁기자 음표가 피어납니다.',
    clearLine2: '기타 선율이 깊어졌습니다 — 물빛 음표 획득!'
  },
  {
    n: 3,
    title: '어둠 속 버섯 숲의 자장가',
    ribbon: '자장가',
    where: '버섯 숲 깊은 곳',
    /* 3-1 · 64자 */
    campfire: '버섯 숲 깊은 곳에서 킹슬라임이 잠들지 못하고 폭주하고 있습니다. 자장가가 필요해요. 기타 선율로 진정시켜 주세요.',
    hint: '오른쪽 포탈로 가 킹슬라임을 진정시키세요.',
    goals: [
      { id: 'boss', text: '킹슬라임을 진정시키기', need: 1, get: (s) => s.boss || 0 }
    ],
    npc: {
      healer: '나무가 아파하고 있어요. 버섯 숲의 잠이 흐트러지면, 나무도 같이요. 조심히 다녀오세요.',
      shop: '포션 챙겨 가게. 깊은 데선 물약도 모자랄지 몰라. 하나라도 더 챙겨 두라고.'
    },
    piece: 'lullaby',
    clearTitle: '제3장 클리어',
    clearLine1: '킹슬라임이 조용히 잠들었습니다.',
    clearLine2: '수호 단풍나무가 황금빛으로 피어납니다.'
  },
  {
    n: 4,
    title: '마을의 합주',
    ribbon: '합주',
    where: '단풍마을 모닥불',
    /* 4-1 · 71자 */
    campfire: '세 조각이 모였습니다. 모닥불 앞에 마을 사람들을 부르면, 오래 잊고 있던 합주가 시작될 거예요. 은동이도 귀를 세우고 있어요.',
    hint: '모닥불로 돌아가 세 조각으로 합주를 열어 보세요.',
    goals: [
      { id: 'chorus', text: '모닥불에서 마을의 합주 열기', need: 1, get: (s) => s.chorus || 0 }
    ],
    npc: {
      healer: '이제 다 함께 연주해 볼까요? 모닥불 앞에서 기다릴게요. 음치는 조금 나지만요.',
      shop: '합주라면 내 장구 하나쯤은 흔쾌히 빌려 주지! 자, 시작해 보자고. 손이 아직 기억하구먼.'
    },
    piece: 'chorus',
    clearTitle: '제4장 클리어',
    clearLine1: '사람들의 소리가 밤하늘로 퍼집니다.',
    clearLine2: '단풍마을의 멜로디가 완성되었습니다.'
  }
];

/* 보스 진정/계승 분기 문구 — 연주(E)로 마무리할 때 */
const BOSS_CALM = {
  boss: {
    ratio: 0.2,
    prompt: '기타 선율로 잠을 청해 보세요',
    toast: '킹슬라임이 잠들었습니다',
    float: '…잠들었습니다',
    guide: '기타 선율(E)로 진정시키세요',
    color: '#ffe06a'
  },
  boss2: {
    ratio: 0.15,
    prompt: '기타 선율로 답해 보세요',
    toast: '아르카가 무기를 거두었습니다',
    float: '계승',
    guide: '기타 선율(E)로 답하세요',
    color: '#cfe4ff'
  }
};

function defaultStory() {
  return {
    ch: 1, greet: {}, hunt: 0, deliver: 0, fish: 0, play: 0, boss: 0, chorus: 0,
    pieces: {}, cleared: [], guitar: 1, bloom: 1, ending: false,
    rest: 0, played: 0,
    /* 검수 반영본에서 늘어난 진행 표시 (없던 세이브는 기본값) */
    fireRead: 0, npcSeen: {}, highland: false, bloomSeen: false
  };
}

function normalizeStory(raw) {
  const out = defaultStory();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const ch = Math.floor(Number(raw.ch));
  if (ch >= 1 && ch <= 4) out.ch = ch;
  if (raw.greet && typeof raw.greet === 'object' && !Array.isArray(raw.greet)) {
    for (const k of Object.keys(raw.greet)) if (raw.greet[k]) out.greet[k] = true;
  }
  for (const k of ['hunt', 'deliver', 'fish', 'play', 'boss', 'chorus', 'rest', 'played']) {
    const n = Math.floor(Number(raw[k]));
    if (n > 0) out[k] = n;
  }
  if (raw.pieces && typeof raw.pieces === 'object' && !Array.isArray(raw.pieces)) {
    for (const k of Object.keys(MELODY_PIECES)) if (raw.pieces[k]) out.pieces[k] = true;
  }
  if (Array.isArray(raw.cleared)) {
    out.cleared = raw.cleared.map(n => Math.floor(Number(n)))
      .filter(n => n >= 1 && n <= 4)
      .filter((n, i, a) => a.indexOf(n) === i)
      .sort((a, b) => a - b);
  }
  const fireRead = Math.floor(Number(raw.fireRead));
  if (fireRead >= 1 && fireRead <= 4) out.fireRead = fireRead;
  if (raw.npcSeen && typeof raw.npcSeen === 'object' && !Array.isArray(raw.npcSeen)) {
    for (const k of ['healer', 'shop']) {
      const n = Math.floor(Number(raw.npcSeen[k]));
      if (n > 0) out.npcSeen[k] = n;
    }
  }
  out.highland = !!raw.highland;
  out.guitar = Number(raw.guitar) >= 2 ? 2 : 1;
  out.bloom = Number(raw.bloom) >= 2 ? 2 : 1;
  out.bloomSeen = !!raw.bloomSeen || out.bloom >= 2;
  out.ending = !!raw.ending || out.cleared.includes(4);
  const maxCleared = out.cleared.length ? out.cleared[out.cleared.length - 1] : 0;
  out.ch = Math.min(4, Math.max(out.ch, maxCleared + 1));
  if (out.ending) out.ch = 4;
  return out;
}

const Story = {
  state() {
    return (typeof Game !== 'undefined' && Game.player && Game.player.story)
      ? Game.player.story : defaultStory();
  },

  chapter(n) {
    const s = this.state();
    const num = n || s.ch || 1;
    return STORY_CHAPTERS[clamp(num, 1, 4) - 1];
  },

  /** 챕터 시작 리본용 짧은 제목 (14자 이내) */
  ribbon(n) {
    const ch = this.chapter(n);
    return ch ? (ch.ribbon || ch.title) : '';
  },

  isCleared(n) { return this.state().cleared.includes(n); },

  bossCalm(bossType) { return BOSS_CALM[bossType] || BOSS_CALM.boss; },

  goals(chapter, s) {
    const st = s || this.state();
    return (chapter || this.chapter()).goals.map(g => {
      let prog = 0;
      try { prog = Number(g.get(st)) || 0; } catch (e) { prog = 0; }
      const done = st.ending || prog >= g.need;
      return { id: g.id, text: g.text, need: g.need, prog: done ? g.need : Math.min(g.need, prog), done };
    });
  },

  progressText(chapter, s) {
    const gs = this.goals(chapter, s);
    const done = gs.filter(g => g.done).length;
    return `${done}/${gs.length}`;
  },

  pieceIds() {
    const s = this.state();
    return Object.keys(MELODY_PIECES).filter(k => s.pieces[k]);
  },

  pieceCount() { return this.pieceIds().length; },

  hasPiece(id) { return !!this.state().pieces[id]; },

  /** 목표 카운터 증가 (현재 챕터의 목표일 때만) */
  bump(id, n) {
    const s = this.state();
    if (s.ending) return false;
    const ch = this.chapter();
    if (!ch || !ch.goals.some(g => g.id === id)) return false;
    s[id] = (s[id] || 0) + (n || 1);
    this.check();
    return true;
  },

  /* ---------------- 장면별 훅 ---------------- */
  greet(npcId) {
    const s = this.state();
    if (s.ch !== 1 || s.ending || !npcId) return false;
    if (s.greet[npcId]) return false;
    s.greet[npcId] = true;
    const n = Object.keys(s.greet).length;
    if (typeof UI !== 'undefined') {
      UI.toast(`인사 나누기 ${Math.min(2, n)}/2`, '#ffe9a6');
    }
    this.check();
    return true;
  },

  onKill(type) {
    const s = this.state();
    if (s.ch !== 1 || s.ending) return;
    if (type === 'boss') return;
    this.bump('hunt', 1);
  },

  wantsScore() {
    const s = this.state();
    return s.ch === 2 && !s.ending && (s.fish || 0) < 1;
  },

  onScoreFound() {
    const s = this.state();
    if (s.ch !== 2 || s.ending) return false;
    s.fish = (s.fish || 0) + 1;
    if (typeof UI !== 'undefined') {
      UI.toast('모닥불에서 연주해 보세요', '#8fd8ff');
    }
    this.check();
    return true;
  },

  onBossCalmed() {
    const s = this.state();
    if (s.ch !== 3 || s.ending) return false;
    s.boss = (s.boss || 0) + 1;
    this.check();
    return true;
  },

  /** 3-5 — 마을로 돌아와 단풍나무가 2단계로 피어나는 순간 */
  onReturnBloom() {
    const s = this.state();
    if (s.ending || s.bloom < 2 || s.bloomSeen) return false;
    s.bloomSeen = true;
    if (typeof Game !== 'undefined' && Game.player) {
      Game.chapterFlash = 1.4;
      Game.addSparkle(MAPS.town.guardian.x, MAPS.town.guardian.y - 140, '#ffd06a', 30);
      if (typeof UI !== 'undefined') UI.toast('수호 단풍나무가 황금빛으로 피어납니다', '#ffe06a');
    }
    return true;
  },

  /* ---------------- 완료 ---------------- */
  check() {
    const s = this.state();
    if (s.ending) return false;
    const ch = this.chapter();
    if (!ch) return false;
    const gs = this.goals(ch, s);
    if (gs.length && gs.every(g => g.done)) {
      this.complete(ch);
      return true;
    }
    return false;
  },

  complete(ch) {
    const s = this.state();
    if (s.cleared.includes(ch.n)) return false;
    s.cleared.push(ch.n);
    if (ch.piece && MELODY_PIECES[ch.piece]) s.pieces[ch.piece] = true;
    if (ch.n === 2) s.guitar = 2;
    if (ch.n === 3) { s.bloom = 2; s.bloomSeen = false; }
    if (ch.n === 4) s.ending = true; else s.ch = ch.n + 1;
    s.greet = {}; s.hunt = 0; s.deliver = 0; s.fish = 0; s.play = 0; s.boss = 0; s.chorus = 0;
    s.fireRead = 0;
    if (ch.n !== 4 && s.npcSeen) s.npcSeen = {};

    const piece = ch.piece ? MELODY_PIECES[ch.piece] : null;
    if (typeof Game !== 'undefined' && Game.player) {
      const banner = {
        t: 5.6, max: 5.6, style: 'clear',
        title: ch.clearTitle,
        lines: [ch.clearLine1, ch.clearLine2]
      };
      /* 4장은 합주 연출(9초 + 2초 정적)이 끝난 뒤 클리어 배너를 띄운다 */
      if (ch.n === 4 && Game.finaleT > 0) Game.storyBannerPending = banner;
      else Game.storyBanner = banner;
      /* 3순위 — 챕터 클리어 연출: 따뜻한 섬광 + 흩날리는 잎 */
      Game.chapterFlash = 1.4;
      Game.shake(ch.n === 4 ? 3 : 3.5);
      for (let i = 0; i < 14; i++) {
        Game.addEffect({
          type: 'confetti', x: Game.player.x + rand(-150, 150), y: rand(40, 160),
          life: rand(2.0, 3.2), maxLife: 3.2,
          vx: rand(-18, 18), vy: rand(28, 64), spin: rand(0.4, 1.2),
          color: pick(['#ffb45a', '#ffe06a', '#ff8a6a', '#c8a8ff'])
        });
      }
      if (piece) {
        Game.addFloat(Game.player.x, Game.player.y - 92, `멜로디 조각 · ${piece.short}`, piece.color, 16);
        Game.addSparkle(Game.player.x, Game.player.y - 46, piece.color, 26);
        Game.addEffect({ type: 'pillar', x: Game.player.x, y: Game.player.y, life: 1.2, maxLife: 1.2, color: piece.color });
      }
      /* 클리어 배너가 끝난 뒤 다음 장 리본을 이어서 보여 준다 */
      const next = ch.n < 4 ? STORY_CHAPTERS[ch.n] : null;
      if (next) {
        Game.storyBannerNext = {
          t: 4.2, max: 4.2, style: 'start',
          title: `제${next.n}장 · ${next.ribbon || next.title}`,
          lines: [next.hint]
        };
      }      Sound.play('story');
      Game.saveGame();
    }
    return true;
  },

  /* ---------------- 모닥불 · NPC 대사 ---------------- */
  /** 모닥불 창을 열 때마다 호출 — 첫 방문/반복 문구를 가른다 */
  markCampfireRead() {
    const s = this.state();
    s.fireRead = this.chapter().n;
    return s.fireRead;
  },

  /** 모닥불 내레이션 — 장 진행 · 엔딩 후 시간대/고원 분기 4종 */
  campfireLine(opts) {
    const o = opts || {};
    const s = this.state();
    if (s.ending) {
      if (s.highland || o.highland) return CAMPFIRE_ENDING_LINES.highland;
      const hour = o.hour === undefined ? new Date().getHours() : Number(o.hour);
      if (hour >= 5 && hour < 11) return CAMPFIRE_ENDING_LINES.morning;
      if (hour >= 20 || hour < 5) return CAMPFIRE_ENDING_LINES.night;
      return CAMPFIRE_ENDING_LINES.base;
    }
    const ch = this.chapter();
    if (!ch) return '';
    if (ch.n === 1 && s.pieces.ember && ch.campfireLit) return ch.campfireLit;
    if (ch.campfireRepeat && s.fireRead === ch.n) return ch.campfireRepeat;
    return ch.campfire;
  },

  /** NPC 대화를 열 때 호출 — 에필로그 분기 순환 */
  noteNpcTalk(npcId) {
    const s = this.state();
    if (!npcId) return 0;
    s.npcSeen = s.npcSeen || {};
    const n = s.npcSeen[npcId] || 0;
    s.npcSeen[npcId] = Math.min(9, n + 1);
    return n;
  },

  npcLine(npcId) {
    const s = this.state();
    const ch = this.chapter();
    if (!ch) return '';
    if (s.ending) {
      const set = NPC_ENDING_LINES[npcId];
      if (!set) return '';
      const n = (s.npcSeen && s.npcSeen[npcId]) || 0;
      if (npcId === 'healer') {
        if (typeof Game !== 'undefined' && Game.player && Game.player.job) return set.job;
        if (n === 0) return set.main;
        if (n === 1) return set.repeat;
        return set.enhance;
      }
      if (n === 0) return set.main;
      if (n === 1) return set.repeat;
      if (n === 2) return set.ledger;
      return set.enhance;
    }
    return (ch.npc && ch.npc[npcId]) || '';
  },

  /** 모닥불: 멜로디 연주 (진행 목표 반영) */
  playAtCampfire() {
    const s = this.state();
    const pieces = this.pieceIds();
    if (!pieces.length) return false;
    s.played = (s.played || 0) + 1;
    if (typeof Sound !== 'undefined') Sound.play(s.guitar >= 2 ? 'guitar2' : 'guitar');
    if (typeof Game !== 'undefined' && Game.player) {
      const cf = MAPS.town.campfire || { x: Game.player.x, y: Game.player.y };
      for (let i = 0; i < Math.max(4, pieces.length * 2); i++) {
        Game.addEffect({
          type: 'note', x: cf.x + rand(-22, 22), y: cf.y - 40 - rand(0, 10),
          life: rand(0.9, 1.5), maxLife: 1.5,
          vx: rand(-22, 22), vy: rand(-70, -38),
          color: MELODY_PIECES[pieces[i % pieces.length]].color, note: i
        });
      }
      Game.addSparkle(cf.x, cf.y - 30, '#ffe9a6', 16);
    }
    this.bump('play', 1);
    return true;
  },

  /** 4장: 마을의 합주 — 연출은 Game.startFinale() (주민 실루엣 · 박수 · 2초 정적) */
  finale() {
    const s = this.state();
    if (s.ch !== 4 || s.ending) return false;
    if (this.pieceCount() < 3) return false;
    if (typeof Game !== 'undefined' && Game.player && typeof Game.startFinale === 'function') {
      Game.startFinale();
    }
    s.chorus = 1;
    this.check();
    return true;
  },

  /** HUD/추적기용 요약 */
  snapshot() {
    const s = this.state();
    const ch = this.chapter();
    return {
      chapter: ch,
      goals: ch ? this.goals(ch, s) : [],
      pieces: this.pieceIds(),
      totalChapters: STORY_CHAPTERS.length,
      cleared: s.cleared.slice(),
      ending: s.ending
    };
  }
};
