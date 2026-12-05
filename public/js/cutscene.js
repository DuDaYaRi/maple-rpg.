'use strict';

/* ============================================================
   단풍 RPG — 2단계: 전용 컷신 · 타자기 대사창 시스템
     · 일러스트 배경 + 표정 초상화 + 화자 이름 + 타자기 효과
     · Space/클릭 다음 대사 · 건너뛰기 버튼 · ESC
     · '이야기 다시보기'에서 프롤로그~제6장 다시 감상
   ============================================================ */

const CUTSCENE_SCENES = {
  /* ---------------- 프롤로그 ---------------- */
  prologue: {
    id: 'prologue',
    chapter: 0,
    kicker: 'PROLOGUE',
    title: '도시에서 내려온 사람',
    bg: null,
    tint: 'rgba(10,16,30,0.55)',
    lines: [
      { who: '나레이션', text: '새벽 두 시. 도시의 불빛은 꺼지지 않고, 책상 위엔 식은 커피와 답장하지 못한 메시지만 쌓여 있습니다.' },
      { who: '나레이션', text: '어머니의 메시지가 도착했습니다. 「오두막 열쇠, 우편함에 넣어 뒀어. 쉬고 싶으면 가 봐. 아무도 안 뭐래.」' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '…아무도 안 뭐래, 라고.' },
      { who: '은동이', text: '발밑에서 크림색 강아지가 고개를 들어 올려다봅니다. 이름표엔 「은동이」.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '할아버지가 너한테 했던 말, 기억나. "이 녀석은 노래를 알아본다"고 했지. …지금 가자.' },
      { who: '나레이션', bg: 'cutscene-cabin', tint: 'rgba(255,170,90,0.06)', text: '세 시간을 달려 도착한 오두막. 문 앞에 낡은 기타 한 자루가 기대어 있고, 발밑에서 단풍잎이 바스락거립니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '…돌아왔네. 할아버지.' }
    ]
  },

  /* ---------------- 1장 도입 (모닥불) ---------------- */
  ch1: {
    id: 'ch1',
    chapter: 1,
    kicker: 'CHAPTER 1',
    title: '모닥불에 불을 붙이며',
    bg: 'bg-town',
    tint: 'rgba(30,46,70,0.42)',
    lines: [
      { who: '나레이션', text: '단풍마을의 모닥불은 오래 꺼져 있습니다. 재는 차갑고, 마을은 숨을 죽인 채입니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'base', side: 'right', text: '할아버지가 늘 불을 지피던 자리… 장작은 아직 말라 있네.' },
      { who: '은동이', text: '은동이가 재 위에 코를 킁킁대다가, 유준의 바지를 물고 모닥불 쪽으로 당깁니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'happy', side: 'right', text: '그래, 너도 기억하는구나. 불씨 하나만 살리면 뭐가 달라질까.' },
      { who: '나레이션', text: '불씨가 작게 살아납니다. 마을의 멜로디가 아직 꺼지지 않았다는 듯이.' }
    ]
  },

  /* ---------------- 2장 ---------------- */
  ch2: {
    id: 'ch2',
    chapter: 2,
    kicker: 'CHAPTER 2',
    title: '물가에 뜬 첫 번째 음표',
    bg: 'bg-town',
    tint: 'rgba(70,140,180,0.28)',
    lines: [
      { who: '나레이션', text: '제1장의 불씨가 마을에 온기를 돌려주었습니다. 그러나 물가에는 아직 누군가의 기다림이 떠 있습니다.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'happy', side: 'left', text: '모닥불이 살아났네요. …물 위에 악보 한 장이 떠내려왔다는 소문, 들으셨어요?' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '악보요? 할아버지가 쓰던 그 종이 같은데.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '부두에서 낚싯대로 건져 보세요. 젖은 종이는 오래 기다리지 못해요.' },
      { who: '나레이션', text: '제2장 · 물가에 뜬 첫 번째 음표 — 유준은 낡은 낚싯대를 메고 부두로 향합니다.' }
    ]
  },

  /* ---------------- 3장 ---------------- */
  ch3: {
    id: 'ch3',
    chapter: 3,
    kicker: 'CHAPTER 3',
    title: '어둠 속 버섯 숲의 자장가',
    bg: 'bg-hill',
    tint: 'rgba(44,26,70,0.45)',
    lines: [
      { who: '나레이션', text: '악보의 멜로디가 물빛 음표로 피어났습니다. 그러나 언덕 너머 숲은 아직 잠들지 못하고 있습니다.' },
      { who: '덕팔', portrait: 'portrait-deokpal', expr: 'serious', side: 'left', text: '버섯 숲 깊은 데서 킹슬라임이 폭주한대. 잠이 흐트러지면 나무도 같이 아파하지.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '자장가가 필요하다는 거군요. 제가 불러 볼게요.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '무리하지 마세요. 숲은 소리를 기억하니까, 천천히요.' },
      { who: '나레이션', text: '제3장 · 어둠 속 버섯 숲의 자장가 — 기타를 메고 숲으로 향합니다.' }
    ]
  },

  /* ---------------- 4장 ---------------- */
  ch4: {
    id: 'ch4',
    chapter: 4,
    kicker: 'CHAPTER 4',
    title: '마을의 합주',
    bg: 'bg-town',
    tint: 'rgba(255,170,80,0.10)',
    lines: [
      { who: '나레이션', text: '킹슬라임이 조용히 잠들고, 수호 단풍나무가 두 번째 빛으로 황금빛이 되었습니다.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'happy', side: 'left', text: '나무가 피었어요…! 마을 사람들도 이 빛을 봐야 해요.' },
      { who: '덕팔', portrait: 'portrait-deokpal', expr: 'laugh', side: 'left', text: '허허, 합주라면 내 장구 하나쯤은 빌려 주지. 모닥불 앞으로 모이자고!' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'happy', side: 'right', text: '세 조각이 모였으니… 이번엔 혼자가 아니네요.' },
      { who: '나레이션', text: '제4장 · 마을의 합주 — 오래 잊고 있던 소리가 사람들 사이에서 시작됩니다.' }
    ]
  },

  /* ---------------- 5장 ---------------- */
  ch5: {
    id: 'ch5',
    chapter: 5,
    kicker: 'CHAPTER 5',
    title: '안개 너머의 뱃노래',
    bg: 'bg-highland',
    tint: 'rgba(40,70,90,0.40)',
    lines: [
      { who: '나레이션', text: '합주가 끝난 밤, 바다에서 낡은 악보가 돌아왔습니다. 안개 너머에서 낮은 뱃노래가 들립니다.' },
      { who: '덕팔', portrait: 'portrait-deokpal', expr: 'serious', side: 'left', text: '파도가 밀어 올린 물건은 제 주인을 기억한다네. 저 선장도 누군가를 기다리겠지.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '조가비와 표류 악보를 모으면… 그 노래에 답할 수 있을까요.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '안개는 길을 삼키지만, 소리는 삼키지 못해요. 조심히 다녀오세요.' },
      { who: '나레이션', text: '제5장 · 안개 너머의 뱃노래 — 조가비가 모인 해안으로 가는 길이 열립니다.' }
    ]
  },

  /* ---------------- 6장 도입 ---------------- */
  ch6: {
    id: 'ch6',
    chapter: 6,
    kicker: 'CHAPTER 6',
    title: '단풍나무 아래 남은 악보',
    bg: 'cutscene-score',
    tint: 'rgba(255,180,100,0.06)',
    lines: [
      { who: '나레이션', text: '유령 선장 루카가 닻을 거두고 안개가 걷혔습니다. 마을로 돌아온 유준의 손에는 오래된 악보가 들려 있습니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '이건… 할아버지 필체예요. 마지막 소절이 비어 있어.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'base', side: 'left', text: '할아버지가 마지막으로 치던 노래래요. 악보를 다 채우지 못했다고 하셨죠.' },
      { who: '덕팔', portrait: 'portrait-deokpal', expr: 'base', side: 'left', text: '수호 단풍나무 아래에 뭔가 묻어 두셨다는 말, 나도 들었어. 한번 찾아보게.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '제6장 · 단풍나무 아래 남은 악보. …이번엔 제가 마지막 소절을 채워 볼게요.' }
    ]
  },

  /* ---------------- 6장 · 악보 발견 ---------------- */
  discover: {
    id: 'discover',
    chapter: 6,
    kicker: 'CHAPTER 6',
    title: '단풍나무 아래에서',
    bg: 'cutscene-score',
    tint: 'rgba(255,200,120,0.12)',
    lines: [
      { who: '나레이션', text: '수호 단풍나무 뿌리 사이, 마른 잎에 싸인 통 하나가 묻혀 있습니다. 뚜껑 안쪽에 할아버지의 글씨가 있습니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '"손자가 오면, 나머지를 들려주게." …이 악보, 절반만 채워져 있어.' },
      { who: '은동이', text: '은동이가 악보 위에 코를 얹고, 아주 작게 짖습니다. 멍.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '할아버지의 기억을 모아야겠어. 마리도, 덕팔도, 모닥불도 이 소절을 알고 있을 거야.' }
    ]
  },

  /* ---------------- 7장 도입 (구름 너머의 시계탑) ---------------- */
  ch7: {
    id: 'ch7',
    chapter: 7,
    kicker: 'CHAPTER 7',
    title: '구름 너머의 시계탑',
    bg: 'bg-cloud_road',
    tint: 'rgba(255,190,120,0.08)',
    lines: [
      { who: '나레이션', text: '마지막 소절을 채운 밤, 고원 너머에서 아주 낮은 초침 소리가 들려옵니다. 마을의 시계는 오래전에 멈췄는데, 저 소리는 아직 살아 있습니다.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'worry', side: 'left', text: '구름 위에 길이 하나 열렸어요. 할아버지가 노래에 적어 두었던 「구름 너머의 시계탑」… 진짜 있었네요.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'surprise', side: 'right', text: '시간이 멈춘 곳에 누군가 기다리고 있다는 거군요. 이번엔 제가 먼저 인사할게요.' },
      { who: '덕팔', portrait: 'portrait-deokpal', expr: 'serious', side: 'left', text: '구름 길은 발밑이 흔들린다네. 그리고 시계탑 꼭대기의 수호자는 시간을 다루지. 함부로 대하지 말게.' },
      { who: '은동이', text: '은동이가 구름 길 끝을 향해 짧게 짖고, 꼬리를 세워 앞장섭니다. 멍!' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '제7장 · 구름 너머의 시계탑. 멈춘 초침에도 노래는 닿을 거예요.' }
    ]
  },

  /* ---------------- 7장 클리어 (시간이 다시 흐르며) ---------------- */
  ch7end: {
    id: 'ch7end',
    chapter: 7,
    kicker: 'CHAPTER 7',
    title: '다시 걷는 초침',
    bg: 'cutscene-ensemble',
    tint: 'rgba(255,214,150,0.10)',
    lines: [
      { who: '나레이션', text: '마지막 음이 성소 제단에 닿자, 멈춰 있던 초침이 아주 천천히 다시 걷기 시작합니다. 톱니 사이로 별빛 모래가 흐릅니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'happy', side: 'right', text: '…들리세요? 시간이 다시 숨을 쉬고 있어요.' },
      { who: '크로노스', text: '오래 기다렸다, 조율자여. 네 노래는 멈춘 것까지도 다시 흐르게 하는구나.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'happy', side: 'left', text: '시계탑이 빛나고 있어요. 마을의 시계도, 이제는 같은 박자로 걸을 거예요.' },
      { who: '나레이션', text: '제7장 · 구름 너머의 시계탑 — 시간의 수호자가 길을 비켜 주었습니다. 성소 제단에는 다시 도전할 수 있습니다.' }
    ]
  },

  /* ---------------- 엔딩 · 마지막 선율 ---------------- */
  finale: {
    id: 'finale',
    chapter: 6,
    kicker: 'FINALE',
    title: '단풍나무 아래의 연주자',
    bg: 'cutscene-ensemble',
    tint: 'rgba(255,170,70,0.08)',
    lines: [
      { who: '나레이션', text: '세 사람과 한 마리가 수호 단풍나무 아래에 모였습니다. 오래된 악보의 빈 소절에 유준의 손끝이 닿습니다.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'resolve', side: 'right', text: '할아버지. 이 소절, 이제 제가 채워도 될까요.' },
      { who: '나레이션', text: '기타 줄이 울립니다. 마리가 화음을 얹고, 덕팔이 장구를 두드리고, 은동이가 목을 젖힙니다.' },
      { who: '마리', portrait: 'portrait-mari', expr: 'happy', side: 'left', text: '…들려요. 마을 전체가 같은 노래를 부르고 있어요.' },
      { who: '덕팔', portrait: 'portrait-deokpal', expr: 'laugh', side: 'left', text: '허허! 이거야말로 진짜 합주구먼. 할아버지도 들으셨겠어.' },
      { who: '유준', portrait: 'portrait-yujun', expr: 'happy', side: 'right', text: '…돌아왔어요, 할아버지. 이제 다 채웠습니다.' },
      { who: '나레이션', text: '단풍마을의 멜로디가 완성되었습니다 — 칭호 「단풍나무 아래의 연주자」를 얻었습니다.' }
    ]
  }
};

/* 다시보기 목록 순서 */
const CUTSCENE_ORDER = ['prologue', 'ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'discover', 'finale', 'ch7', 'ch7end'];

/* 다시보기 카드 문구 */
const CUTSCENE_LABELS = {
  prologue: { name: '프롤로그', sub: '도시에서 내려온 사람' },
  ch1: { name: '제1장', sub: '모닥불에 불을 붙이며' },
  ch2: { name: '제2장', sub: '물가에 뜬 첫 번째 음표' },
  ch3: { name: '제3장', sub: '어둠 속 버섯 숲의 자장가' },
  ch4: { name: '제4장', sub: '마을의 합주' },
  ch5: { name: '제5장', sub: '안개 너머의 뱃노래' },
  ch6: { name: '제6장', sub: '단풍나무 아래 남은 악보' },
  discover: { name: '제6장 · 악보', sub: '단풍나무 아래에서' },
  finale: { name: '피날레', sub: '단풍나무 아래의 연주자' },
  ch7: { name: '제7장', sub: '구름 너머의 시계탑' },
  ch7end: { name: '제7장 · 클리어', sub: '다시 걷는 초침' }
};

const CUTSCENE_SPEAKER = {
  '나레이션': '#cfe4ff',
  '유준': '#ffe2a8',
  '마리': '#b8f0b0',
  '덕팔': '#ffc98a',
  '은동이': '#ffd9a0',
  '크로노스': '#ffe6a0'
};

const Cutscene = {
  active: null,
  queue: [],
  autoStart: false,
  skipRect: null,
  lastTick: 0,
  fontFamily: '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif',

  scene(id) { return CUTSCENE_SCENES[id] || null; },
  isActive() { return !!this.active; },

  /* ---------------- 큐 ---------------- */
  queueScene(id) {
    if (!CUTSCENE_SCENES[id]) return false;
    if (this.active && this.active.id === id) return false;
    if (this.queue.indexOf(id) >= 0) return false;
    this.queue.push(id);
    return true;
  },
  clearQueue() { this.queue.length = 0; },
  takeQueued(game) {
    if (!this.queue.length) return null;
    if (!this.canAutoStart(game)) return null;
    return this.queue.shift();
  },
  canAutoStart(game) {
    if (!this.autoStart || !game) return false;
    if (game.transition || game.cutin) return false;
    if (game.storyBanner || game.storyBannerNext) return false;
    if (game.player && game.player.dead) return false;
    if (typeof UI !== 'undefined' && UI.panel) return false;
    if (game.fish && game.fish.state !== 'idle') return false;
    return true;
  },
  /** 큐에 있는 컷신을 실제로 재생 — Game.update가 매 프레임 호출 */
  pump(game) {
    if (this.active) return false;
    const id = this.takeQueued(game);
    if (!id) return false;
    return this.play(id);
  },

  /* ---------------- 재생 상태 ---------------- */
  play(id, opts) {
    const scene = CUTSCENE_SCENES[id];
    if (!scene || !scene.lines || !scene.lines.length) return false;
    this.queue = this.queue.filter(q => q !== id);
    this.active = {
      id, scene, idx: 0, charT: 0, t: 0, lineT: 0,
      fadeIn: 0, skipped: false,
      after: (opts && opts.after) || this.defaultAfter(id)
    };
    this.skipRect = null;
    this.lastTick = 0;
    /* 컷신을 연 입력이 첫 대사를 즉시 넘기지 않도록 소비 */
    for (const k of ['jump', 'attack', 'interact', 'close']) Input.justDown.delete(k);
    if (typeof Sound !== 'undefined') Sound.play('story');
    return true;
  },

  /** 컷신 고유 후처리 — 6장 도입은 어떤 경로로 재생해도 6장을 연다 */
  defaultAfter(id) {
    if (id === 'ch6') {
      return () => { if (typeof Story !== 'undefined') Story.startCh6(); };
    }
    if (id === 'ch7') {
      return () => { if (typeof Story !== 'undefined') Story.startCh7(); };
    }
    return null;
  },

  line() {
    const a = this.active;
    return a ? a.scene.lines[a.idx] : null;
  },
  lineCount() { return this.active ? this.active.scene.lines.length : 0; },
  isTyping() {
    const a = this.active, l = this.line();
    return !!a && !!l && a.charT < l.text.length;
  },
  completeLine() {
    const l = this.line();
    if (this.active && l) this.active.charT = l.text.length;
  },
  advance() {
    const a = this.active;
    if (!a) return false;
    if (this.isTyping()) { this.completeLine(); if (typeof Sound !== 'undefined') Sound.play('select'); return true; }
    if (a.idx < a.scene.lines.length - 1) {
      a.idx++; a.charT = 0; a.lineT = 0;
      if (typeof Sound !== 'undefined') Sound.play('select');
      return true;
    }
    this.finish(false);
    return true;
  },
  skip() {
    if (!this.active) return false;
    this.finish(true);
    return true;
  },
  finish(skipped) {
    const a = this.active;
    if (!a) return false;
    this.active = null;
    this.skipRect = null;
    if (typeof Sound !== 'undefined') Sound.play('story');
    if (a.after) {
      try { a.after(!!skipped); } catch (e) { /* 콜백 실패가 게임을 멈추지 않게 */ }
    }
    return true;
  },

  /* ---------------- 진행 ---------------- */
  update(dt, game) {
    const a = this.active;
    if (!a) return false;
    a.t += dt;
    a.lineT += dt;
    if (a.fadeIn < 1) a.fadeIn = Math.min(1, a.fadeIn + dt / 0.28);
    const l = this.line();
    if (l && a.charT < l.text.length) {
      const speed = l.speed || 52;
      const before = Math.floor(a.charT);
      a.charT = Math.min(l.text.length, a.charT + dt * speed);
      const after = Math.floor(a.charT);
      if (after !== before && after - this.lastTick >= 3 && typeof Sound !== 'undefined') {
        this.lastTick = after;
        Sound.play('tick');
      }
    }
    if (Input.pressed('close')) { this.skip(); return true; }
    if (Input.pressed('jump') || Input.pressed('attack') || Input.pressed('interact')) {
      for (const k of ['jump', 'attack', 'interact']) {
        Input.justDown.delete(k);
        Input.down.delete(k);
      }
      this.advance();
    }
    return true;
  },

  onClick(mx, my) {
    if (!this.active) return false;
    const r = this.skipRect;
    if (r && mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
      this.skip();
      return true;
    }
    this.advance();
    return true;
  },

  /* ---------------- 다시보기 목록 ---------------- */
  /** 저장 진행 상태로 열 수 있는 컷신인가 */
  unlocked(id, story) {
    const s = story || (typeof Story !== 'undefined' ? Story.state() : null);
    if (!s) return id === 'prologue' || id === 'ch1';
    const cleared = Array.isArray(s.cleared) ? s.cleared : [];
    const max = cleared.length ? Math.max.apply(null, cleared) : 0;
    if (id === 'prologue') return true;
    if (id === 'ch1') return true;
    if (id === 'discover') return !!s.ch6Started || max >= 6;
    if (id === 'finale') return !!s.ch6Complete;
    const n = Number(String(id).replace('ch', ''));
    if (!n) return false;
    /* 현재 진행 중인 장까지 열어 둔다 (5장 완료 세이브는 6장 도입까지) */
    return n <= max + 1 || n <= (s.ch || 1) || (s.ch5Complete && n === 6);
  },

  replayList(story) {
    return CUTSCENE_ORDER.map(id => ({
      id,
      label: CUTSCENE_LABELS[id] || { name: id, sub: '' },
      unlocked: this.unlocked(id, story)
    }));
  },

  /* ---------------- 렌더 ---------------- */
  portraitKey(l) {
    if (!l || !l.portrait) return null;
    const expr = l.expr || 'base';
    return expr === 'base' ? l.portrait : l.portrait + '-' + expr;
  },

  wrap(ctx, text, maxW) {
    const out = [];
    const paras = String(text).split('\n');
    for (const para of paras) {
      const words = para.split(' ');
      let cur = '';
      for (const w of words) {
        const test = cur ? cur + ' ' + w : w;
        if (ctx.measureText(test).width <= maxW) { cur = test; continue; }
        if (cur) { out.push(cur); cur = ''; }
        /* 한 단어가 한 줄보다 길면 글자 단위로 나눈다 */
        let piece = w;
        while (ctx.measureText(piece).width > maxW && piece.length > 1) {
          let i = piece.length - 1;
          while (i > 1 && ctx.measureText(piece.slice(0, i)).width > maxW) i--;
          out.push(piece.slice(0, i));
          piece = piece.slice(i);
        }
        cur = piece;
      }
      out.push(cur);
    }
    return out.length ? out : [''];
  },

  roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  },

  drawBackground(ctx, key, time) {
    const img = (key && typeof Art !== 'undefined' && Art.image) ? Art.image(key) : null;
    if (img) {
      const iw = img.naturalWidth || img.width || GAME_W;
      const ih = img.naturalHeight || img.height || GAME_H;
      const sc = Math.max(GAME_W / iw, GAME_H / ih);
      const dw = iw * sc, dh = ih * sc;
      ctx.drawImage(img, (GAME_W - dw) / 2, (GAME_H - dh) / 2, dw, dh);
      return;
    }
    /* 일러스트가 없을 때의 폴백 — 밤하늘 그라데이션 + 흩날리는 단풍잎 */
    const g = ctx.createLinearGradient(0, 0, 0, GAME_H);
    g.addColorStop(0, '#101a2c');
    g.addColorStop(0.55, '#2b2333');
    g.addColorStop(1, '#4a2b22');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, GAME_W, GAME_H);
    ctx.save();
    for (let i = 0; i < 26; i++) {
      const x = ((i * 157 + time * 14 * (1 + (i % 3) * 0.3)) % (GAME_W + 60)) - 30;
      const y = ((i * 83 + time * 22 * (1 + (i % 4) * 0.2)) % (GAME_H + 80)) - 40;
      ctx.globalAlpha = 0.10 + (i % 4) * 0.03;
      ctx.fillStyle = i % 3 === 0 ? '#ff9a5a' : '#ffcf8a';
      ctx.beginPath();
      ctx.ellipse(x, y, 7, 4, time * 0.6 + i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  draw(ctx, game) {
    const a = this.active;
    if (!a) return;
    const l = this.line();
    if (!l) return;
    const sc = a.scene;
    const bgKey = l.bg !== undefined ? l.bg : sc.bg;
    const tint = l.tint || sc.tint;

    ctx.save();
    ctx.globalAlpha = Math.min(1, a.fadeIn);

    this.drawBackground(ctx, bgKey, a.t);
    if (tint) {
      ctx.fillStyle = tint;
      ctx.fillRect(0, 0, GAME_W, GAME_H);
    }
    /* 시네마틱 레터박스 */
    ctx.fillStyle = 'rgba(6,8,12,0.72)';
    ctx.fillRect(0, 0, GAME_W, 18);
    ctx.fillRect(0, GAME_H - 18, GAME_W, 18);
    /* 비네트 */
    const vg = ctx.createRadialGradient(GAME_W / 2, 250, 160, GAME_W / 2, 250, 640);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(4,6,12,0.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, GAME_W, GAME_H);

    /* 장 표시 (좌상단) */
    ctx.textAlign = 'left';
    ctx.font = `bold 11px ${NUM_FONT}`;
    ctx.fillStyle = 'rgba(255,220,150,0.82)';
    ctx.fillText(sc.kicker || '', 34, 46);
    ctx.font = `bold 20px ${this.wrapFont()}`;
    ctx.fillStyle = '#fff2d6';
    ctx.fillText(sc.title || '', 34, 72);

    /* 건너뛰기 버튼 */
    const sr = { x: GAME_W - 148, y: 30, w: 112, h: 30 };
    this.skipRect = sr;
    ctx.fillStyle = 'rgba(8,12,18,0.62)';
    this.roundRect(ctx, sr.x, sr.y, sr.w, sr.h, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,226,170,0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.font = `bold 12px ${this.wrapFont()}`;
    ctx.fillStyle = '#ffe9c4';
    ctx.textAlign = 'center';
    ctx.fillText('건너뛰기 »', sr.x + sr.w / 2, sr.y + 20);
    ctx.font = `9px ${NUM_FONT}`;
    ctx.fillStyle = 'rgba(255,233,196,0.55)';
    ctx.fillText('ESC', sr.x + sr.w / 2, sr.y + sr.h + 12);

    /* 표정 초상화 */
    const pKey = this.portraitKey(l);
    const img = (pKey && typeof Art !== 'undefined' && Art.image) ? Art.image(pKey) : null;
    const side = l.side || 'right';
    const pw = 252, ph = 252;
    const px = side === 'left' ? 30 : GAME_W - pw - 34;
    const py = 86;
    if (img) {
      ctx.save();
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = '#000';
      this.roundRect(ctx, px + 6, py + 8, pw, ph, 14);
      ctx.fill();
      ctx.restore();
      ctx.save();
      this.roundRect(ctx, px, py, pw, ph, 14);
      ctx.clip();
      ctx.drawImage(img, px, py, pw, ph);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,228,176,0.75)';
      ctx.lineWidth = 2;
      this.roundRect(ctx, px, py, pw, ph, 14);
      ctx.stroke();
    }

    /* 대사창 */
    const bx = 46, by = 392, bw = GAME_W - 92, bh = 126;
    const grad = ctx.createLinearGradient(0, by, 0, by + bh);
    grad.addColorStop(0, 'rgba(14,12,10,0.90)');
    grad.addColorStop(1, 'rgba(8,9,13,0.94)');
    ctx.fillStyle = grad;
    this.roundRect(ctx, bx, by, bw, bh, 12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(236,196,116,0.72)';
    ctx.lineWidth = 1.6;
    this.roundRect(ctx, bx, by, bw, bh, 12);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(236,196,116,0.22)';
    ctx.lineWidth = 1;
    this.roundRect(ctx, bx + 5, by + 5, bw - 10, bh - 10, 9);
    ctx.stroke();

    /* 화자 이름표 */
    const who = l.who || '나레이션';
    ctx.font = `bold 14px ${this.wrapFont()}`;
    const nameW = Math.max(92, ctx.measureText(who).width + 34);
    const nx = bx + 22, ny = by - 17;
    ctx.fillStyle = 'rgba(28,20,12,0.96)';
    this.roundRect(ctx, nx, ny, nameW, 28, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(236,196,116,0.85)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = CUTSCENE_SPEAKER[who] || '#ffe9c4';
    ctx.fillText(who, nx + nameW / 2, ny + 19);

    /* 타자기 본문 */
    const tx = bx + 28, ty = by + 34, tw = bw - 56;
    ctx.font = `17px ${this.wrapFont()}`;
    ctx.textAlign = 'left';
    const lines = this.wrap(ctx, l.text || '', tw);
    const visible = Math.max(0, Math.floor(a.charT));
    let left = visible;
    const lineH = 27;
    for (let i = 0; i < lines.length && i < 4; i++) {
      const full = lines[i];
      const part = left >= full.length ? full : full.slice(0, Math.max(0, left));
      left -= full.length;
      if (!part && visible <= 0) break;
      ctx.fillStyle = who === '나레이션' ? '#e2ecf4' : '#fdf3df';
      ctx.fillText(part, tx, ty + i * lineH);
    }

    /* 다음 안내 · 진행도 */
    const isLast = a.idx >= a.scene.lines.length - 1;
    const blink = (Math.sin(a.t * 4.5) + 1) / 2;
    if (!this.isTyping()) {
      ctx.globalAlpha = 0.55 + blink * 0.45;
      ctx.font = `bold 12px ${this.wrapFont()}`;
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffe9c4';
      ctx.fillText(isLast ? 'Space · 닫기 ▼' : 'Space · 다음 ▼', bx + bw - 22, by + bh - 16);
      ctx.globalAlpha = Math.min(1, a.fadeIn);
    }
    ctx.font = `11px ${NUM_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,236,204,0.58)';
    ctx.fillText(`${a.idx + 1} / ${a.scene.lines.length}`, bx + 24, by + bh - 15);

    /* 좌하단 안내는 생략 — Space 안내와 건너뛰기 버튼으로 충분하다 */

    ctx.restore();
  },

  wrapFont() { return this.fontFamily; }
};
