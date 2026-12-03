'use strict';

/* ============================================================
   단풍 RPG — 4장 통합 스토리 「은동이와 단풍마을의 멜로디」
     · 모닥불 · 멜로디 조각 · 챕터/목표 진행 상태
     · 세이브 v4 의 story 필드로 저장된다 (v1~v3 세이브는 자동 병합)
   ============================================================ */

const MELODY_PIECES = {
  ember: { name: '불씨의 멜로디', short: '불씨', color: '#ffb45a' },
  water: { name: '물빛 음표', short: '물빛', color: '#8fd8ff' },
  lullaby: { name: '버섯 숲의 자장가', short: '자장가', color: '#c8a8ff' },
  chorus: { name: '마을의 합주', short: '합주', color: '#ffe06a' }
};

const STORY_CHAPTERS = [
  {
    n: 1,
    title: '모닥불에 불을 붙이며',
    where: '단풍마을',
    campfire: '재가 식은 모닥불 위로 은동이가 코를 킁킁댑니다. "멍!" — 불씨 하나만 살리면, 마을의 멜로디가 다시 시작될지도 몰라요.',
    hint: '마리와 덕팔에게 인사하고, 사냥과 요리로 마을의 온기를 되찾아 보세요.',
    goals: [
      { id: 'greet', text: '마리·덕팔과 인사하기', need: 2, get: (s) => Object.keys(s.greet || {}).length },
      { id: 'hunt', text: '초록버섯의 언덕에서 3마리 사냥', need: 3, get: (s) => s.hunt || 0 },
      { id: 'deliver', text: '첫 요리를 만들어 주민에게 배달', need: 1, get: (s) => s.deliver || 0 }
    ],
    npc: {
      healer: '모닥불에 다시 불이 붙었네요. 덕팔 씨에게도 인사를 나누고, 따뜻한 요리를 한 접시 건네 보세요.',
      shop: '오, 은동이도 왔구먼! 사냥은 좀 해 봤나? 요리솥에 붕어구이 하나 만들어 오면 내가 맛 좀 보지.'
    },
    piece: 'ember',
    clearTitle: '제1장 클리어',
    clearLine1: '모닥불이 활활 타오릅니다. 마을에 온기가 돌아왔어요.',
    clearLine2: '첫 번째 멜로디 조각 「불씨」를 되찾았습니다.'
  },
  {
    n: 2,
    title: '물가에 뜬 첫 번째 음표',
    where: '단풍마을 낚시터',
    campfire: '물 위에 악보 한 장이 떠내려왔다고 합니다. 부두에서 낚싯대로 건져 올려 보세요. 은동이도 꼬리를 세차게 흔들어요.',
    hint: '부두에서 F로 낚시해 잃어버린 악보를 건진 뒤, 모닥불에서 연주해 보세요.',
    goals: [
      { id: 'fish', text: '낚시터에서 잃어버린 악보 건지기', need: 1, get: (s) => s.fish || 0 },
      { id: 'play', text: '모닥불에서 멜로디 조각 연주하기', need: 1, get: (s) => s.play || 0 }
    ],
    npc: {
      healer: '연못가에 반짝이는 게 떠내려왔다던데, 낚싯대로 한번 건져 보시겠어요?',
      shop: '물가에 뭐가 떠 있다더군. 은동이가 벌써 부두 쪽을 보고 있지 않나?'
    },
    piece: 'water',
    clearTitle: '제2장 클리어',
    clearLine1: '악보의 멜로디를 기타로 퉁기자 손끝에서 음표가 피어납니다.',
    clearLine2: '기타 선율이 한 단계 깊어졌습니다 — 물빛 음표 획득!'
  },
  {
    n: 3,
    title: '어둠 속 버섯 숲의 자장가',
    where: '버섯 숲 깊은 곳',
    campfire: '버섯 숲 깊은 곳에서 킹슬라임이 잠들지 못하고 폭주하고 있습니다. 자장가가 필요해요. 기타 선율로 진정시켜 주세요.',
    hint: '언덕 우측 최상단 포탈로 버섯 숲에 들어가 킹슬라임을 진정시키세요.',
    goals: [
      { id: 'boss', text: '킹슬라임을 진정시키기', need: 1, get: (s) => s.boss || 0 }
    ],
    npc: {
      healer: '버섯 숲의 기운이 무겁습니다. 수호 단풍나무도 빛을 잃었어요.',
      shop: '버섯 숲 깊은 곳이 심상치 않아. 포션은 넉넉히 챙겨 가게!'
    },
    piece: 'lullaby',
    clearTitle: '제3장 클리어',
    clearLine1: '킹슬라임이 조용히 잠들었습니다.',
    clearLine2: '수호 단풍나무에 두 번째 빛이 번집니다 — 자장가 획득!'
  },
  {
    n: 4,
    title: '마을의 합주',
    where: '단풍마을 모닥불',
    campfire: '세 조각이 모였습니다. 모닥불 앞에 마을 사람들을 부르면, 오래 잊고 있던 합주가 시작될 거예요.',
    hint: '모닥불로 돌아가 세 조각으로 합주를 열어 보세요.',
    goals: [
      { id: 'chorus', text: '모닥불에서 마을의 합주 열기', need: 1, get: (s) => s.chorus || 0 }
    ],
    npc: {
      healer: '이제 다 함께 연주해 볼까요? 모닥불 앞에서 기다릴게요.',
      shop: '합주라면 내 장기 하나 쯤은 흔쾌히 빌려 주지!'
    },
    piece: 'chorus',
    clearTitle: '제4장 클리어',
    clearLine1: '모닥불 위로 음표가 밤하늘로 흩날립니다.',
    clearLine2: '단풍마을의 멜로디가 완성되었습니다 — 이제 자유롭게 모험을 이어 가세요.'
  }
];

function defaultStory() {
  return {
    ch: 1, greet: {}, hunt: 0, deliver: 0, fish: 0, play: 0, boss: 0, chorus: 0,
    pieces: {}, cleared: [], guitar: 1, bloom: 1, ending: false,
    rest: 0, played: 0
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
  out.guitar = Number(raw.guitar) >= 2 ? 2 : 1;
  out.bloom = Number(raw.bloom) >= 2 ? 2 : 1;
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

  isCleared(n) { return this.state().cleared.includes(n); },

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
      UI.toast('잃어버린 악보를 건졌습니다! 모닥불에서 연주해 보세요', '#8fd8ff');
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
    if (ch.n === 3) s.bloom = 2;
    if (ch.n === 4) s.ending = true; else s.ch = ch.n + 1;
    s.greet = {}; s.hunt = 0; s.deliver = 0; s.fish = 0; s.play = 0; s.boss = 0; s.chorus = 0;

    const piece = ch.piece ? MELODY_PIECES[ch.piece] : null;
    if (typeof Game !== 'undefined' && Game.player) {
      Game.storyBanner = {
        t: 5.6, max: 5.6, style: 'clear',
        title: ch.clearTitle,
        lines: [ch.clearLine1, ch.clearLine2]
      };
      /* 3순위 — 챕터 클리어 연출: 따뜻한 섬광 + 흩날리는 잎 */
      Game.chapterFlash = 1.4;
      Game.shake(3.5);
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
      Sound.play('story');
      Game.saveGame();
    }
    return true;
  },

  /** 모닥불: 스토리 대화 문구 */
  campfireLine() {
    const ch = this.chapter();
    if (this.state().ending) {
      return '모닥불이 환하게 타오릅니다. 은동이가 발치에 누워 꼬리를 천천히 흔들어요. 오늘도 단풍마을은 노래하고 있습니다.';
    }
    return ch ? ch.campfire : '';
  },

  npcLine(npcId) {
    const ch = this.chapter();
    if (!ch) return '';
    if (this.state().ending) {
      return {
        healer: '멜로디가 완성되었네요. 마을이 이렇게 포근했던가요?',
        shop: '허허, 이 노래는 오래 들어도 좋구먼!'
      }[npcId] || '';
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

  /** 4장: 합주 엔딩 */
  finale() {
    const s = this.state();
    if (s.ch !== 4 || s.ending) return false;
    if (this.pieceCount() < 3) return false;
    if (typeof Game !== 'undefined' && Game.player) {
      Game.finaleT = 9;
      Game.storyBanner = {
        t: 2.2, max: 2.2,
        title: '마을의 합주',
        lines: ['모닥불 앞에 마을 사람들이 모였습니다.']
      };
      Sound.play('ending');
      const cf = MAPS.town.campfire || { x: Game.player.x, y: Game.player.y };
      for (let i = 0; i < 60; i++) {
        Game.addEffect({
          type: 'note', x: cf.x + rand(-60, 60), y: cf.y - rand(30, 90),
          life: rand(1.0, 2.2), maxLife: 2.2,
          vx: rand(-60, 60), vy: rand(-140, -60),
          color: pick(['#ffb45a', '#8fd8ff', '#c8a8ff', '#ffe06a']), note: i
        });
      }
      Game.shake(4);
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
