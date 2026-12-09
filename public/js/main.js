'use strict';

/* ============================================================
   단풍 RPG — 게임 루프 / 전투 / 맵 이동 / 저장
   ============================================================ */
/* v45 — 스킬 이펙트 강도 프리리셋 (F3으로 순환, localStorage에 기억) */
const FX_LEVELS = [
  { id: 'low', name: '낮음', scale: 0.4, cap: 110 },
  { id: 'normal', name: '보통', scale: 0.7, cap: 190 },
  { id: 'high', name: '높음', scale: 1, cap: 300 }
];
const FX_STORE_KEY = 'maple-fx-level';

const Game = {
  canvas: null,
  ctx: null,
  player: null,
  monsters: [],
  drops: [],
  effects: [],
  hazards: [],
  shots: [],
  respawns: [],
  gathers: [],
  pet: null,
  melodyCd: 0,
  melodyCdMax: 9.5,
  storyBanner: null,
  storyBannerNext: null,
  prologuePending: false,
  finaleT: 0,
  finaleAcc: 0,
  finaleStage: 0,
  finaleSilence: 0,
  silhouettes: [],
  fish: { state: 'idle', t: 0, waitT: 0, biteT: 0, biteWindow: 0.9, bobX: 0, bobY: 0, result: null, perfect: false },
  camera: { x: 0 },
  time: 0,
  paused: false,
  transition: null,
  shakeT: 0,
  shakeAmt: 0,
  flashRed: 0,
  hitStop: 0,
  critFlash: 0,
  punchT: 0,
  chapterFlash: 0,
  cutin: null,
  levelFlash: 0,
  bossIntro: 0,
  bossDefeat: 0,  saveTimer: 0,
  resetting: false,
  bossPeace: {},
  last: 0,
  started: false,
  /* v40 — 콤보 10/25/50 강조 연출 타이머 */
  comboFlashT: 0,
  comboFlashN: 0,
  /* v45 — 이펙트 강도 프리셋 인덱스 (FX_LEVELS) */
  fxLevelIdx: 1,

  init() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;

    const saved = Save.load();
    this.player = new Player(saved);
    if (saved && saved.muted) Sound.muted = true;
    if (saved && saved.bgmMuted) BGM.muted = true;
    /* v45 — 이펙트 강도: 저장된 값을 읽고, 없으면 기기(모바일)에 맞춰 시작 */
    this.fxLevelIdx = this.loadFxLevel();
    if (!MAPS[this.player.mapId]) this.player.mapId = 'town';

    Input.init();
    Art.preload();
    /* 2단계 — 컷신 자동 재생은 실제 브라우저(네이티브 Image)에서만 켠다.
       헤드리스 스모크 테스트의 가짜 Image로는 켜지지 않아 월드 진행을 방해하지 않는다. */
    if (typeof Cutscene !== 'undefined' && typeof Image !== 'undefined' && /\[native code\]/.test(String(Image))) {
      Cutscene.autoStart = true;
    }
    UI.init(this);
    /* 3-2단계 — 협동 방 클라이언트 (방에 들어가기 전에는 아무것도 하지 않는다) */
    if (typeof Net !== 'undefined') Net.init(this);
    /* 모바일 — 휴대폰·태블릿에서 가상 스틱과 버튼을 띄운다 */
    if (typeof Touch !== 'undefined') Touch.init();
    this.registerServiceWorker();
    /* BGM — 첫 입력/클릭 전까지는 트랙만 정해 두고 AudioContext는 열지 않는다 */
    BGM.track = this.bgmDesired();
    BGM.duckValue = 1;
    this.buildMonsters();
    /* 은동이 — 주인 곁에 소환 */
    this.pet = new Pet();
    this.pet.placeNear(this);

    this.camera.x = clamp(this.player.x - GAME_W / 2, 0, MAPS[this.player.mapId].width - GAME_W);
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('beforeunload', () => this.saveGame());

    document.getElementById('reviveBtn').addEventListener('click', () => this.revive());
    document.getElementById('confirmYes').addEventListener('click', () => {
      this.resetting = true;
      Save.clear();
      setTimeout(() => location.reload(), 60);
    });
    document.getElementById('confirmNo').addEventListener('click', () => {
      document.getElementById('confirmwin').classList.remove('show');
      this.paused = !!UI.panel;
    });
    document.getElementById('importYes').addEventListener('click', () => UI.confirmImport());
    document.getElementById('importNo').addEventListener('click', () => UI.cancelImport());

    if (!saved) {
      this.prologuePending = true;
      UI.toast('단풍마을에 오신 걸 환영해요!', '#ffe9a6');
      UI.toast('은동이가 함께해요 — Q 멍! · E 기타 선율', '#ffd9a0');
    } else {
      UI.toast(`저장된 모험을 불러왔어요 · LV ${this.player.level}`, '#cfe8ff');
    }
    UI.toast(MAPS[this.player.mapId].hint, '#dcefff');
    if (this.player.story) {
      const st = this.player.story;
      if (st.ch >= 5 && !st.ch8Complete) {
        /* 5~8장 — 불러온 장의 안내를 한 번 보여 준다 */
        const ch = Story.chapter();
        this.storyBanner = { t: 4.2, max: 4.2, style: 'start', title: `제${ch.n}장 · ${Story.ribbon()}`, lines: [ch.hint] };
      } else if (st.ch < 5 && !st.ending) {
        const ch = Story.chapter();
        this.storyBanner = { t: 4.2, max: 4.2, style: 'start', title: `제${ch.n}장 · ${Story.ribbon()}`, lines: [ch.hint] };
      }
    }

    this.last = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  },

  /** 오프라인 실행·빠른 재방문 — https(또는 localhost)에서만 */
  registerServiceWorker() {
    try {
      if (typeof navigator === 'undefined' || !navigator.serviceWorker) return false;
      const host = (typeof location !== 'undefined' && location.hostname) || '';
      const secure = location.protocol === 'https:' || host === 'localhost' || host === '127.0.0.1';
      if (!secure) return false;
      navigator.serviceWorker.register('sw.js').catch(() => { /* 실패해도 게임은 그대로 */ });
      return true;
    } catch (e) { return false; }
  },

  resize() {
    const stage = document.getElementById('stage');
    const s = stage.clientWidth / GAME_W;
    stage.style.setProperty('--s', String(s));
  },

  buildMonsters() {
    const map = MAPS[this.player.mapId];
    this.monsters = map.spawns.map((s, i) => {
      /* v40 — 필드 몬스터 스폰 시 11% 확률로 엘리트 */
      const m = new Monster(s.type, s.x, s.y, { rollElite: true });
      /* 3-2단계: 협동 방에서 같은 몬스터를 가리키는 안정적인 id */
      m.sid = 's' + i;
      return m;
    });
    this.drops = [];
    this.hazards = [];
    this.shots = [];
    this.respawns = [];
    this.buildGathers();
    this.fish = { state: 'idle', t: 0, waitT: 0, biteT: 0, biteWindow: 0.9, bobX: 0, bobY: 0, result: null, perfect: false };
    /* 3단계 — 성소 제단의 최종 결전: 제11장 진행 중에만 3페이즈 보스 */
    this.raid = null;
    if (this.player.mapId === 'sanctum' && typeof Story !== 'undefined') {
      const st = Story.state();
      if (st.ch === 11 && !st.ch11Complete) {
        const boss = this.monsters.find(m => m.type === 'boss4');
        if (boss && boss.setupFinalRaid) boss.setupFinalRaid();
        this.initRaid();
      }
    }
  },

  /* ---------------- 3단계 — 제11장 최종 결전 (3페이즈) ---------------- */
  initRaid() {
    this.raid = {
      phase: 1, t: 0, lines: [], lineIdx: 0, lineT: 0, lastLine: null, lastLineT: 0,
      silence: 0, capacity: 0, noteIdx: 0, notes: 0, done: false, rewind: 0
    };
    return this.raid;
  },

  /** 1페이즈 끝 — 되감기: 인연 버프를 지우고 화음으로 침묵을 밀어낸다 */
  enterRaidPhase2() {
    if (!this.raid || this.raid.phase !== 1) return false;
    const p = this.player;
    this.raid.phase = 2;
    this.raid.t = 0;
    this.raid.lineT = 0;
    this.raid.lineIdx = 0;
    this.raid.silence = 1;
    this.raid.rewind = 1.3;
    this.raid.lines = (typeof Story !== 'undefined') ? Story.raidHarmonyLines() : [];
    /* 되감기 — 화면이 뒤로 감기고 소리가 먹먹해진다. 인연 버프는 잠시 지워진다 */
    if (p) {
      p.buffs = [];
      p.invuln = Math.max(p.invuln, 1.6);
    }
    this.flashRed = 0;
    this.chapterFlash = 1.2;
    this.shake(10);
    this.addEffect({ type: 'melody', x: p ? p.x : GAME_W / 2, y: p ? p.y - 40 : 240, life: 1.6, maxLife: 1.6, radius: 260, color: '#8fd8ff' });
    /* v45 — 되감기는 화면: 어두운 물결이 화면 가장자리에서 안쪽으로 + 시계 인장 */
    this.addEffect({ type: 'darkWave', x: GAME_W / 2, y: VIEW_BOTTOM * 0.62, r: 520, color: '#5aa0b0', body: 'rgba(6,14,20,0.62)', seed: 8, life: 1.3, maxLife: 1.3, squash: 1 });
    if (p) this.addEffect({ type: 'sigil', x: p.x, y: p.y - 4, r: 96, owner: 'boss', color: '#8fd8ff', life: 1.2, maxLife: 1.2, linger: true, dir: -1 });
    if (typeof Sound !== 'undefined') Sound.play('chronowarn');
    if (typeof UI !== 'undefined') UI.toast('시간이 되감겨요 — 인연의 화음이 박을 되돌려요', '#8fd8ff');
    if (typeof Story !== 'undefined') Story.progress('raid1');
    return true;
  },

  enterRaidPhase3() {
    if (!this.raid || this.raid.phase !== 2) return false;
    const r = this.raid;
    r.phase = 3;
    r.t = 0;
    r.capacity = (typeof Story !== 'undefined') ? Story.ensembleCapacity() : 0;
    r.notes = Math.max(4, Math.min(8, 4 + Math.floor(r.capacity / 10)));
    r.noteIdx = 0;
    const boss = this.monsters.find(m => m.finalRaid);
    if (boss) boss.hp = Math.ceil(boss.maxHp * 0.30);
    this.chapterFlash = 1.0;
    this.shake(4);
    if (typeof Sound !== 'undefined') Sound.play('story');
    /* v45 — 합주로 넘어가는 순간: 조율사 발밑의 인장이 밝아지며 넓게 퍼진다 */
    if (boss) {
      this.addEffect({ type: 'rayBurst', x: boss.x, y: boss.y - boss.h * 0.5, len: 120, rays: 16, color: '#ffe6a0', core: '#ffffff', life: 0.7, maxLife: 0.7 });
      this.addEffect({ type: 'sigil', x: boss.x, y: boss.y - 4, r: 120, owner: 'player', color: '#ffe6a0', life: 1.1, maxLife: 1.1, fadeIn: true });
      this.addEffect({ type: 'darkWave', x: boss.x, y: boss.y - 8, r: 180, color: '#c05a6a', body: 'rgba(24,6,18,0.55)', seed: 6, life: 0.9, maxLife: 0.9 });
    }
    if (typeof UI !== 'undefined') UI.toast(`합주 게이지 ${r.capacity}/50 — E로 마지막 소절을 연주하세요`, '#ffe6a0');
    if (typeof Story !== 'undefined') Story.progress('raid2');
    return true;
  },

  /** 3페이즈 — E 한 번에 한 마디. 게이지가 길수록 연주가 길다 */
  ensemblePress() {
    const r = this.raid;
    const p = this.player;
    if (!r || r.phase !== 3 || !p) return false;
    if (r.noteIdx >= r.notes) return this.finishRaid();
    r.noteIdx++;
    p.guitarTimer = 0.7;
    if (typeof Sound !== 'undefined') Sound.play('guitar2');
    const cols = ['#ffe06a', '#ffb45a', '#8fd8ff', '#c8a8ff', '#a8e0a0'];
    for (let i = 0; i < 8; i++) {
      this.addEffect({
        type: 'note', x: p.x + rand(-26, 26), y: p.y - 40 - rand(0, 16),
        life: rand(0.8, 1.4), maxLife: 1.4, vx: rand(-60, 60), vy: rand(-110, -50),
        color: cols[(r.noteIdx + i) % cols.length], note: i, double: i % 3 === 1
      });
    }
    this.addEffect({ type: 'melody', x: p.x, y: p.y - 36, life: 0.8, maxLife: 0.8, radius: 200, color: '#ffe06a' });
    /* v45 — 한 마디가 얹힐 때마다 발밑 룬과 화면 끝의 음표 섬광 */
    this.addEffect({ type: 'runeRing', x: p.x, y: p.y - 6, r: 54, color: '#ffe6a0', life: 0.7, maxLife: 0.7, fadeIn: true });
    const boss = this.monsters.find(m => m.finalRaid);
    if (boss) this.addEffect({ type: 'rayBurst', x: boss.x, y: boss.y - boss.h * 0.5, len: 46, rays: 10, color: '#ffe6a0', core: '#ffffff', life: 0.4, maxLife: 0.4 });
    this.addFloat(p.x, p.y - 100, `합주 ${r.noteIdx}/${r.notes}`, '#ffe6a0', 14);
    if (r.noteIdx >= r.notes) {
      if (typeof UI !== 'undefined') UI.toast('마지막 박이에요 — 한 번 더 E로 끝음을!', '#ffe06a');
    }
    return true;
  },

  finishRaid() {
    const r = this.raid;
    const p = this.player;
    if (!r || r.done) return false;
    r.done = true;
    r.phase = 4;
    const boss = this.monsters.find(m => m.finalRaid);
    if (boss) {
      boss.finalRaid = false;
      boss.hp = 0;
      boss.calmed = true;
      boss.calmTimer = 1.4;
      boss.state = 'calm';
      boss.calmReady = true;
      boss.finalRaidDone = true;
    }
    if (p) {
      p.guitarTimer = 1.6;
      this.addEffect({ type: 'pillar', x: p.x, y: p.y, life: 1.6, maxLife: 1.6, color: '#fff2c0' });
      this.addEffect({ type: 'melody', x: p.x, y: p.y - 36, life: 2.0, maxLife: 2.0, radius: 340, color: '#ffe6a0' });
      for (let i = 0; i < 26; i++) {
        this.addEffect({
          type: 'note', x: p.x + rand(-80, 80), y: p.y - rand(20, 90),
          life: rand(1.2, 2.2), maxLife: 2.2, vx: rand(-40, 40), vy: rand(-140, -70),
          color: ['#ffe06a', '#ffd6a0', '#c8a8ff', '#8fd8ff'][i % 4], note: i
        });
      }
    }
    this.chapterFlash = 1.6;
    this.shake(8);
    if (typeof Sound !== 'undefined') Sound.play('ending');
    if (typeof Story !== 'undefined') Story.progress('raid3');
    return true;
  },

  updateRaid(dt) {
    const r = this.raid;
    if (!r || r.phase !== 2) return;
    /* 성소를 벗어나면 되감기 연출을 멈춘다 */
    if (this.player && this.player.mapId !== 'sanctum') return;
    r.t += dt;
    r.lineT += dt;
    if (r.rewind > 0) r.rewind = Math.max(0, r.rewind - dt);
    if (r.lastLineT > 0) r.lastLineT = Math.max(0, r.lastLineT - dt);
    const gap = 1.45;
    if (r.lineT >= gap) {
      r.lineT = 0;
      const line = r.lines[r.lineIdx];
      if (line) {
        r.lastLine = line;
        r.lastLineT = 1.4;
        r.lineIdx++;
        r.silence = Math.max(0, 1 - r.lineIdx / Math.max(1, r.lines.length));
        const p = this.player;
        this.addEffect({ type: 'note', x: p.x + rand(-30, 30), y: p.y - 50, life: 1.2, maxLife: 1.2, vx: rand(-20, 20), vy: -70, color: line.color, note: r.lineIdx });
        this.addSparkle(p.x, p.y - 40, line.color, 10);
        if (typeof Sound !== 'undefined') Sound.play('select');
      } else {
        this.enterRaidPhase3();
      }
    }
  },


  buildGathers() {
    const map = MAPS[this.player.mapId];
    this.gathers = (map.gathers || []).map((g, i) => ({
      id: g.kind + '-' + i, kind: g.kind, x: g.x, y: g.y,
      ready: true, timer: 0, respawn: g.respawn || 24
    }));
  },

  /* ---------------- 루프 ---------------- */
  loop(now) {
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (!isFinite(dt)) dt = 0;
    dt = Math.min(dt, 0.05);
    this.time += dt;

    this.update(dt);
    if (typeof Touch !== 'undefined') Touch.update(dt, this);
    this.draw();
    Input.endFrame();
    requestAnimationFrame((t) => this.loop(t));
  },

  update(dt) {
    /* BGM — 맵/상황 트랙 선택 · 연출 덕킹 · 스케줄링 */
    this.updateBGM(dt);

    /* 3-2단계 — 협동 방: 원격 캐릭터 보간·상태 전송·몬스터 스냅샷.
       방에 들어가지 않았으면 Net.update 는 즉시 돌아온다. */
    if (typeof Net !== 'undefined') Net.update(dt, this);

    /* 2단계 — 전용 컷신이 열려 있으면 월드 대신 대사창만 진행한다 */
    if (typeof Cutscene !== 'undefined') {
      if (Cutscene.active) {
        Cutscene.update(dt, this);
        this.saveTimer += dt;
        return;
      }
      Cutscene.pump(this);
      if (Cutscene.active) {
        Cutscene.update(dt, this);
        this.saveTimer += dt;
        return;
      }
    }

    /* 3단계 — 제11장 2페이즈: 인연의 화음 타임라인 */
    if (this.raid) this.updateRaid(dt);

    /* 대화 모달(NPC · 모닥불)이 열려 있으면 Space·Enter는 '대사 넘기기' 전용.
       점프·공격 입력이 게임으로 새어 나가지 않도록 여기서 먼저 소비한다.
       (필드에서는 Space가 점프만 하도록 상호작용 트리거에서 Space를 뺐다.) */
    if (UI.dialogOpen()) {
      if (Input.pressed('attack') || Input.pressed('skill') || Input.pressed('interact')) {
        Input.justDown.delete('attack'); Input.down.delete('attack');
        Input.justDown.delete('skill'); Input.down.delete('skill');
        Input.justDown.delete('interact'); Input.down.delete('interact');
      }
      if (Input.pressed('jump')) {
        Input.justDown.delete('jump');
        Input.down.delete('jump');
        UI.dialogNext();
      }
      if (Input.pressed('chat')) {
        Input.justDown.delete('chat');
        Input.down.delete('chat');
        UI.dialogNext();
      }
    }
    // UI 창
    if (Input.pressed('stats') && UI.panel !== 'shop' && UI.panel !== 'healer' && UI.panel !== 'death' && UI.panel !== 'craft') {
      UI.openStats();
    }
    if (Input.pressed('craft')) {
      if (UI.panel === 'craft') UI.closePanel();
      else if (!UI.panel) UI.openCraft();
    }
    if (Input.pressed('dex') && UI.panel !== 'death') {
      if (UI.panel === 'dex') UI.closePanel();
      else UI.openDex();
    }
    if (Input.pressed('job') && UI.panel !== 'death') {
      if (UI.panel === 'job') UI.closePanel();
      else UI.openJobSelect();
    }
    if (Input.pressed('quest') && UI.panel !== 'death' && !UI.dialogOpen()) {
      if (UI.panel === 'quests') UI.closePanel();
      else UI.openQuests();
    }
    /* 3번 — H: 내 집 (가구·텃밭·트로피) */
    if (Input.pressed('home') && UI.panel !== 'death') {
      if (UI.panel === 'home') UI.closePanel();
      else UI.openHome();
    }
    /* v15 — 인연 창 (N) */
    if (Input.pressed('bonds') && UI.panel !== 'death') {
      if (UI.panel === 'bonds') UI.closePanel();
      else UI.openBonds();
    }
    if (UI.panel === 'stats' && Input.pressed('close')) UI.closePanel();
    if (UI.panel === 'dex' && Input.pressed('close')) UI.closePanel();
    if (UI.panel === 'job' && Input.pressed('close')) UI.closePanel();
    if (UI.panel && UI.panel !== 'death' && Input.pressed('close')) UI.closePanel();
    // 요리 섭취는 창이 열려 있어도 가능 (3 키)
    if (Input.pressed('food') && !this.player.dead && this.player.buffs && this.fish.state === 'idle') this.useFood();

    /* ---------- 3-2단계: 협동 방 — 채팅(Enter) · 방 창(M) ---------- */
    if (typeof Net !== 'undefined') {
      if (Input.pressed('chat') && Net.active && !UI.panel && !Net.chatOpen) {
        Net.openChat(this);
      }
      if (Input.pressed('multi') && !UI.panel) {
        UI.openMulti();
        return;
      }
    }

    const map = MAPS[this.player.mapId];

    // 이펙트 / 화면 효과는 항상 갱신
    this.updateEffects(dt);
    this.melodyCd = Math.max(0, this.melodyCd - dt);
    /* 대화창 뒤에서 장면 배너가 지나가지 않도록 월드와 함께 멈춘다 */
    if (!UI.panel) {
      if (this.storyBanner) {
        this.storyBanner.t -= dt;
        if (this.storyBanner.t <= 0) {
          this.storyBanner = null;
          if (this.storyBannerNext) { this.storyBanner = this.storyBannerNext; this.storyBannerNext = null; }
        }
      } else if (this.storyBannerNext) {
        this.storyBanner = this.storyBannerNext;
        this.storyBannerNext = null;
      }
    }
    this.updateFinale(dt);
    this.shakeT = Math.max(0, this.shakeT - dt);
    this.flashRed = Math.max(0, this.flashRed - dt);
    this.levelFlash = Math.max(0, this.levelFlash - dt);
    this.critFlash = Math.max(0, this.critFlash - dt);
    this.punchT = Math.max(0, this.punchT - dt);
    this.chapterFlash = Math.max(0, this.chapterFlash - dt);
    this.bossIntro = Math.max(0, this.bossIntro - dt);
    this.bossDefeat = Math.max(0, this.bossDefeat - dt);
    if (this.cutin) {
      const c = this.cutin;
      c.t += dt;
      if (!c.thumped && c.t >= 0.5) {
        c.thumped = true;
        this.shake(9);
        Sound.play(c.key === 'cutin-captain' ? 'boss3warn' : c.key === 'cutin-arka' ? 'boss2warn' : 'bosswarn');
      }
      if (c.t >= c.dur) this.cutin = null;
    }
    if (this.transition) {
      this.transition.t += dt;
      const half = this.transition.dur / 2;
      if (this.transition.t >= half && !this.transition.done) {
        this.transition.done = true;
        this.doMapSwitch(this.transition.target);
      }
      if (this.transition.t >= this.transition.dur) this.transition = null;
    }

    /* 보스 컷인 연출 중에는 월드를 잠시 멈춰 연출에 집중 */
    if (this.cutin) {
      this.saveTimer += dt;
      return;
    }

    /* v45 — F3: 스킬 이펙트 강도 순환 (낮음 → 보통 → 높음) */
    if (Input.pressed('fxlevel')) {
      Input.justDown.delete('fxlevel'); Input.down.delete('fxlevel');
      this.cycleFxLevel();
    }

    if (this.paused || this.player.dead) {
      // 창이 열려 있으면 월드 정지 (이펙트만)
      this.saveTimer += dt;
      if (this.saveTimer > 8) { this.saveTimer = 0; this.saveGame(); }
      return;
    }

    /* 히트스톱 — 짧은 정지 프레임 동안 월드 시간을 거의 멈춘다 */
    let step = dt;
    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - dt);
      step = dt * (this.hitStop > 0 ? 0.04 : 0.6);
    }

    /* ---------- 4단계: 모닥불 상호작용 (↑ / F / 클릭) — 2단계 컷신 분기 포함 ---------- */
    if (!this.transition && (Input.pressed('up') || Input.pressed('interact'))) {
      const cf = this.nearCampfire();
      if (cf) {
        Input.justDown.delete('up'); Input.down.delete('up');
        Input.justDown.delete('interact'); Input.down.delete('interact');
        this.tryCampfire();
        return;
      }
    }

    /* 마을 게시판은 ↑/F, 어디서든 L 키로 열 수 있다 (Space는 점프 전용) */
    if (!this.transition && (Input.pressed('up') || Input.pressed('interact'))) {
      const board = this.nearQuestBoard();
      if (board) {
        Input.justDown.delete('up'); Input.down.delete('up');
        Input.justDown.delete('interact'); Input.down.delete('interact');
        UI.openQuests();
        return;
      }
    }

    /* ---------- v15: 오두막 문 · 신발장 · 연습판 · 수문 (F 전용 — ↑는 포탈로 남긴다) ---------- */
    if (!this.transition && Input.pressed('interact')) {
      const sp = this.nearStoryPoint();
      if (sp) {
        Input.justDown.delete('interact'); Input.down.delete('interact');
        this.useStoryPoint(sp);
        return;
      }
    }

    /* ---------- 4단계: 은동이 짖기 · 기타 선율 / 5단계: 직업 스킬 ---------- */    if (this.fish.state === 'idle' && !this.player.dead && !UI.panel) {
      if (Input.pressed('bark') && this.pet) this.pet.bark(this);
      if (Input.pressed('melody')) this.playMelody();
      if (Input.pressed('js1')) this.castJobSkill(0);
      if (Input.pressed('js2')) this.castJobSkill(1);
      if (Input.pressed('js3')) this.castJobSkill(2);
      if (Input.pressed('js4')) this.castJobSkill(3);
    }

    /* ---------- 3번: 내 집 — 텃밭 · 트로피 · 가구 (F / ↑) ---------- */
    if (!this.transition && (Input.pressed('interact') || Input.pressed('up'))) {
      const plotIdx = this.nearHomePlot();
      if (plotIdx >= 0) {
        Input.justDown.delete('interact'); Input.down.delete('interact');
        Input.justDown.delete('up'); Input.down.delete('up');
        UI.openHome('garden', plotIdx);
        return;
      }
      if (this.nearTrophyShelf()) {
        Input.justDown.delete('interact'); Input.down.delete('interact');
        Input.justDown.delete('up'); Input.down.delete('up');
        this.trophyTalk();
        return;
      }
      if (this.player.mapId === 'home_room' && Input.pressed('interact')) {
        Input.justDown.delete('interact'); Input.down.delete('interact');
        UI.openHome('furn');
        return;
      }
    }

    /* ---------- 4단계: NPC — ↑ / F 로 말 걸기 (Space는 점프 전용) ---------- */
    if (!this.transition && (Input.pressed('up') || Input.pressed('interact'))) {
      const npc = this.nearNpc();
      if (npc) {
        Input.justDown.delete('up'); Input.down.delete('up');
        Input.justDown.delete('interact'); Input.down.delete('interact');
        UI.openNpc(npc);
        return;
      }
    }

    /* ---------- 생활 콘텐츠 입력 (채집 · 낚시) ---------- */
    const nearG = this.nearGather();
    if (!this.transition) {
      if (this.fish.state === 'bite') {
        if (Input.pressed('interact')) this.hookFish();
      } else if (Input.pressed('interact')) {
        if (!this.interactFishing()) {
          if (nearG) this.gather(nearG);
          else if (this.fishingZone()) this.startFishing();
        }
      }
    }

    if (this.fish.state === 'idle') this.player.update(step, this);
    else this.updateFishing(step);

    // 은동이
    if (this.pet) this.pet.update(step, this);

    // 몬스터
    for (const m of this.monsters) {
      if (typeof Net !== 'undefined' && !Net.controlsMonster(m)) Net.updateGhost(m, step);
      else m.update(step, this);
    }

    // 보스 지진 파동 / 별빛 탄막 / 장판
    const pNow = this.player;
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const hz = this.hazards[i];
      hz.life -= step;
      if (hz.kind === 'shock') {
        hz.x += hz.dir * hz.speed * step;
        if (!hz.hit && !pNow.dead && pNow.onGround && Math.abs(pNow.y - hz.y) < 16 &&
            Math.abs(pNow.x - hz.x) < 26) {
          hz.hit = true;
          pNow.takeDamage(hz.dmg, hz.x - hz.dir * 50, this);
        }
      } else if (hz.kind === 'bolt') {
        hz.x += hz.vx * step;
        hz.y += hz.vy * step;
        hz.vy += 26 * step;
        if (!hz.hit && !pNow.dead) {
          const pb2 = { x: pNow.x - 12, y: pNow.y - 58, w: 24, h: 56 };
          if (rectOverlap(pb2, { x: hz.x - hz.r, y: hz.y - hz.r, w: hz.r * 2, h: hz.r * 2 })) {
            hz.hit = true;
            pNow.takeDamage(hz.dmg, hz.x - Math.sign(hz.vx) * 30, this);
          }
        }
        if (hz.y > 500) hz.life = 0;
      } else if (hz.kind === 'zone') {
        hz.timer -= step;
        if (hz.timer <= 0 && !hz.hit) {
          hz.hit = true;
          this.addEffect({ type: 'burst', x: hz.x, y: hz.y - 24, life: 0.55, maxLife: 0.55, color: hz.color, r: hz.r });
          this.addSparkle(hz.x, hz.y - 24, hz.color || '#cfe4ff', 16);
          if (hz.owner === 'player') {
            /* 원소 마법 폭발 — 마법진 + 빛기둥 + 다중 충격 링 + 파편 */
            this.addEffect({ type: 'magicCircle', x: hz.x, y: hz.y - 8, life: 0.6, maxLife: 0.6, r: hz.r * 0.72, color: hz.color });
            this.addEffect({ type: 'pillar', x: hz.x, y: hz.y, life: 0.8, maxLife: 0.8, color: hz.color });
            this.addEffect({ type: 'shockRing', x: hz.x, y: hz.y - 4, life: 0.5, maxLife: 0.5, r: hz.r * 0.8, color: hz.color });
            this.addEffect({ type: 'shockRing', x: hz.x, y: hz.y - 4, life: 0.55, maxLife: 0.55, r: hz.r * 1.1, color: '#e4ccff', delay: 0.06 });
            for (let i = 0; i < 12; i++) {
              this.addEffect({
                type: 'spark', x: hz.x + rand(-hz.r * 0.4, hz.r * 0.4), y: hz.y - rand(8, 60),
                vx: rand(-120, 120), vy: rand(-260, -80),
                life: rand(0.3, 0.55), maxLife: 0.55, color: i % 3 ? '#c8a8ff' : '#bff2ff', len: 9
              });
            }
            /* v45 — 착지 섬광 + 사방으로 튀는 밝은 파편 */
            this.addEffect({ type: 'rayBurst', x: hz.x, y: hz.y - 30, len: hz.r * 1.5, rays: 14, color: '#8fe8ff', core: '#ffffff', life: 0.44, maxLife: 0.44 });
            this.fxShards(hz.x, hz.y - 26, 7, hz.color, 240);
            /* v45 — 남는 잔향: 바닥 룬과 기둥이 천천히 사라진다 (한 프레임이 아니라 여운이 남게) */
            this.addEffect({ type: 'runeRing', x: hz.x, y: hz.y - 4, r: hz.r * 0.9, color: hz.color, life: 1.5, maxLife: 1.5, fadeIn: true });
            this.addEffect({ type: 'shockRing', x: hz.x, y: hz.y - 4, life: 1.0, maxLife: 1.0, r: hz.r * 1.35, color: '#bff2ff', thin: true });
            this.addEffect({ type: 'auraOrb', x: hz.x, y: hz.y - 34, r: hz.r * 0.55, color: hz.color, life: 0.9, maxLife: 0.9 });
          } else {
            /* v45 — 보스 장판 폭발은 먹색 덩어리와 갈라진 땅으로 (플레이어 폭발과 즉시 구분) */
            this.fxBossBurst(hz);
          }
          Sound.play(hz.owner === 'player' ? 'magic' : 'quake');
          this.shake(hz.owner === 'player' ? 5 : 7);
          if (hz.owner === 'player') {
            for (const m of this.monsters) {
              if (m.state === 'dead') continue;
              if (Math.hypot(m.x - hz.x, (m.y - m.h / 2) - (hz.y - 24)) <= hz.r + m.w * 0.35) {
                m.takeDamage(Math.max(1, Math.round(hz.dmg * rand(0.92, 1.08))), hz.x, 'skill', false, this, { knock: 2.4, step: 3, attr: 'magic', inflict: hz.inflict || null });
              }
            }
          } else if (!pNow.dead && Math.abs(pNow.x - hz.x) < hz.r && Math.abs(pNow.y - hz.y) < 70) {
            pNow.takeDamage(hz.dmg, hz.x, this);
          }
        }
      }
      if (hz.life <= 0 || hz.x < -70 || hz.x > map.width + 70) this.hazards.splice(i, 1);
    }

    // 플레이어 발사체 (화살 등)
    this.updateShots(step);

    // 접촉 피해
    const p = this.player;
    if (!p.dead) {
      const pb = { x: p.x - 14, y: p.y - 66, w: 28, h: 66 };
      for (const m of this.monsters) {
        if (m.state === 'dead') continue;
        const mb = { x: m.x - m.w / 2 + 3, y: m.y - m.h + 4, w: m.w - 6, h: m.h - 4 };
        if (rectOverlap(pb, mb) && p.invuln <= 0) {
          p.takeDamage(m.dmg || m.cfg.dmg, m.x, this);
          m.vx = (m.x > p.x ? 1 : -1) * 70;
          break;
        }
      }
    }

    // 드롭
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.update(step, this);
      const dx = p.x - d.x, dy = (p.y - 18) - d.y;
      if (Math.hypot(dx, dy) < 30 && !p.dead) {
        this.pickup(d);
        this.drops.splice(i, 1);
        continue;
      }
      if (d.life <= 0) this.drops.splice(i, 1);
    }

    // 리스폰
    for (let i = this.respawns.length - 1; i >= 0; i--) {
      const r = this.respawns[i];
      if (this.time >= r.at) {
        const nm = new Monster(r.type, r.x, r.y, { rollElite: true });
        nm.sid = r.sid || null;
        this.monsters.push(nm);
        this.respawns.splice(i, 1);
      }
    }

    // 채집 포인트 재생성
    for (const g of this.gathers) {
      if (!g.ready) {
        g.timer -= step;
        if (g.timer <= 0) {
          g.ready = true;
          g.timer = 0;
          this.addSparkle(g.x, g.y - 18, '#d8ffc8', 6);
        }
      }
    }

    // MP 자연 회복(2차 패시브 반영) + 직업 스킬 쿨다운
    p.mp = Math.min(p.maxMp, p.mp + p.mpRegen * step);
    p.jsCd[0] = Math.max(0, p.jsCd[0] - step);
    p.jsCd[1] = Math.max(0, p.jsCd[1] - step);
    p.jsCd[2] = Math.max(0, p.jsCd[2] - step);
    /* v40 — 콤보 강조 연출 타이머 */
    this.comboFlashT = Math.max(0, this.comboFlashT - step);

    // 돌진 중 관통 판정
    if (p.dashT > 0 && p.dashHits) {
      const box = { x: p.x - 46, y: p.y - 70, w: 92, h: 66 };
      for (const m of this.monsters) {
        if (m.state === 'dead' || p.dashHits.has(m.id)) continue;
        if (rectOverlap(box, { x: m.x - m.w / 2, y: m.y - m.h, w: m.w, h: m.h })) {
          p.dashHits.add(m.id);
          m.takeDamage(Math.max(1, Math.round(p.atk * 1.9)), p.x, 'skill', false, this, { knock: 2.6, step: 3, inflict: p.chargeInflict || null });
          this.addSlashSpark(m.x, m.y - m.h / 2, 'skill', 3);
        }
      }
    }

    // 카메라
    const targetX = clamp(p.x - GAME_W / 2 + p.facing * 40, 0, map.width - GAME_W);
    this.camera.x = lerp(this.camera.x, targetX, 1 - Math.pow(0.0015, dt));
    this.camera.x = clamp(this.camera.x, 0, map.width - GAME_W);

    // 자동 저장
    this.saveTimer += dt;
    if (this.saveTimer > 8) { this.saveTimer = 0; this.saveGame(); }
  },

  nearNpc() {
    const p = this.player;
    return MAPS[p.mapId].npcs.find(n =>
      Math.abs(p.x - n.x) < 62 && Math.abs(p.y - n.y) < 44);
  },

  /* ---------------- v15: 오두막·수문 이야기 지점 ---------------- */
  nearStoryPoint() {
    const p = this.player;
    if (!p || p.dead) return null;
    const map = MAPS[p.mapId];
    if (!map || !map.storyProps) return null;
    return map.storyProps.find(s => Math.abs(p.x - s.x) < 46 && Math.abs(p.y - s.y) < 46) || null;
  },

  /** F/↑ — 오두막 문 · 매각 상자 · 신발장 · 연습판 · 수문 */
  useStoryPoint(sp) {
    if (!sp) return false;
    const p = this.player;
    const st = p.story;
    const ch = (typeof Story !== 'undefined') ? Story.chapter().n : 0;
    const say = (text, color) => { if (typeof UI !== 'undefined') UI.toast(text, color || '#ffe9b8'); };
    if (sp.id === 'door') {
      if (ch === 1 && !st.hinge) {
        Story.flag('hinge');
        this.addFloat(sp.x, sp.y - 96, '경첩을 조였어요', '#ffe9a6', 15);
        say('문짝이 똑바로 닫혔습니다 — 이제 매각 사진을 찍을 수 있어요', '#ffe9b8');
        Sound.play('enhance');
      } else if (ch === 1 && !st.salePhoto) {
        Story.flag('salePhoto');
        this.addFloat(sp.x, sp.y - 96, '찰칵', '#cfe8ff', 15);
        say('매각 사진을 찍었습니다 — 문이 처지지 않습니다', '#cfe8ff');
        Sound.play('select');
      } else if (!st.hinge) {
        say('헐거운 경첩입니다. 제1장에서 다시 살펴보세요', '#ffe9b8');
      } else {
        say('문짝이 똑바로 닫혀 있습니다', '#ffe9b8');
      }
      return true;
    }
    if (sp.id === 'boxes') {
      if (ch === 12 && !st.boxClear && st.firstFire) {
        Story.progress('boxClear');
        this.addFloat(sp.x, sp.y - 92, '컵 두 개', '#ffe9b8', 15);
        say('상자에서 컵 두 개를 꺼내 식탁에 놓았습니다 — 하나는 맞은편', '#ffe9b8');
        Sound.play('select');
        return true;
      }
      if (st.boxClear) say('빈 매각 상자입니다. 이제는 의자로 씁니다', '#ffe9b8');
      else say(st.salePhoto ? '매각 상자에 컵 하나가 남아 있습니다… 아직 비우지 않았습니다' : '아직 비우지 않은 매각 상자입니다. 끈이 묶여 있습니다', '#ffe9b8');
      return true;
    }
    if (sp.id === 'shoeRack') {
      if (!st.scoreCover) {
        Story.flag('scoreCover');
        this.addFloat(sp.x, sp.y - 90, '접힌 악보 표지', '#ffe9a6', 15);
        say('가죽끈에 묶인 악보 표지입니다 — 할아버지 이름만 보입니다', '#ffe9a6');
        Sound.play('gather');
      } else {
        say('악보 표지의 접힌 윗부분은 아직 굳어 있습니다', '#ffe9b8');
      }
      return true;
    }
    if (sp.id === 'board') {
      if (ch === 9 && !st.lastSection) {
        if (typeof Cutscene !== 'undefined') {
          Cutscene.play('ch9', { after: () => { Story.progress('lastSection'); } });
        } else Story.progress('lastSection');
        return true;
      }
      if (ch === 4 && !st.practice) {
        Story.flag('practice');
        this.addFloat(sp.x, sp.y - 90, '운지 숫자 4 · 세로획 두 번', '#ffe9a6', 15);
        say('연습판에서 운지를 짚어 봅니다 — 4를 쓸 때 세로획이 두 번 남습니다', '#ffe9a6');
        Sound.play('gather');
      } else if (ch === 4) {
        say('연습판의 건반이 조용히 눌려 있습니다', '#ffe9b8');
      } else {
        say('할아버지의 연습판입니다. 건반 하나가 아직 따뜻합니다', '#ffe9b8');
      }
      return true;
    }
    /* ---------------- 2단계 — 거점 이야기 지점 · 8장 ---------------- */
    if (sp.id === 'saplings') {
      if (ch === 9 && !st.ch9Complete && !st.farewellRoot) {
        Story.progress('farewellRoot');
        this.addFloat(sp.x, sp.y - 96, '첫 묘목', '#a8e0a0', 15);
        this.addSparkle(sp.x, sp.y - 40, '#a8e0a0', 20);
        say('단비와 첫 묘목을 함께 심었습니다 — 물이 와도 잠기지 않게', '#a8e0a0');
        return true;
      }
      say(st.rootBoss ? '골잠이가 물을 나눠 준 뒤, 어린 묘목이 다시 초록을 올렸습니다' : '단비가 지키는 어린 묘목입니다. 물이 모자라서 잎이 조금 처져 있습니다', '#a8e0a0');
      return true;
    }
    if (sp.id === 'rootSluice') {
      if (st.rootBoss) say('열린 수문으로 물이 밭과 수로로 나뉘어 흐릅니다', '#8fd8ff');
      else say('골잠이가 수문을 제 앞발로 누르고 있습니다. 물빛의 낮은 박을 들려주세요', '#8fd8ff');
      return true;
    }
    if (sp.id === 'tideLantern1' || sp.id === 'tideLantern2' || sp.id === 'tideLantern3') {
      if (ch === 6 && !st.ch6Complete && (st.lanterns || 0) < 3) {
        if (Story.progress('lantern')) {
          this.addFloat(sp.x, sp.y - 96, '유도등이 밝아져요', '#ffe6a0', 15);
          this.addSparkle(sp.x, sp.y - 40, '#ffe6a0', 24);
          Sound.play('enhance');
        }
      } else if ((st.lanterns || 0) >= 3) {
        say('유도등 세 개가 안개 너머로 길을 비춥니다', '#ffe6a0');
      } else {
        say('아직 꺼진 유도등입니다. 제6장에서 뱃노래로 밝힐 수 있습니다', '#c8d8e8');
      }
      return true;
    }
    if (sp.id === 'envelope1' || sp.id === 'envelope2' || sp.id === 'envelope3') {
      if (ch === 7 && !st.ch7Complete && (st.envelopes || 0) < 3) {
        if (Story.progress('envelope')) {
          this.addFloat(sp.x, sp.y - 90, '젖은 봉투를 받았어요', '#f0d8ff', 15);
          Sound.play('gather');
        }
      } else if ((st.envelopes || 0) >= 3) {
        say('받아 낸 봉투는 이솔의 반송함에 가지런히 놓였습니다', '#f0d8ff');
      } else {
        say('바람에 날린 봉투입니다. 제7장에서 받아 낼 수 있습니다', '#c8d8e8');
      }
      return true;
    }
    if (sp.id === 'postbox') {
      if (ch === 9 && !st.ch9Complete && !st.farewellMail) {
        Story.progress('farewellMail');
        this.addFloat(sp.x, sp.y - 96, '새 주소', '#f0d8ff', 15);
        this.addSparkle(sp.x, sp.y - 40, '#f0d8ff', 20);
        say('이솔이 새 봉투에 「오두막, 단풍마을」이라고 적어 봅니다', '#f0d8ff');
        return true;
      }
      say(st.mailBoss ? '반송함이 닫혀 있습니다. 이솔이 한 통씩 주소를 확인합니다' : '뚜껑이 뜯긴 반송함입니다. 봉투가 아직 숨을 죽이고 있습니다', '#f0d8ff');
      return true;
    }
    if (sp.id === 'bell') {
      if (ch === 7 && !st.ch7Complete && !st.bellHeard) {
        if (Story.progress('bell')) {
          this.addFloat(sp.x, sp.y - 92, '여섯 번째 박', '#ffe6a0', 16);
          this.addSparkle(sp.x, sp.y - 40, '#ffe6a0', 26);
          Sound.play('story');
        }
      } else if (st.bellHeard) {
        say('일곱 번째 자리는 비어 있습니다. 종이도 허공에서 조용히 멈춰 있습니다', '#ffe6a0');
      } else {
        say('삐뚤어진 계절종입니다. 아직 종을 들을 때가 아닙니다', '#c8d8e8');
      }
      return true;
    }
    if (sp.id === 'scoreTable') {
      if (ch === 8 && !st.ch8Score) {
        if (typeof Cutscene !== 'undefined') {
          Cutscene.play('ch8reveal', { after: () => {
            Story.progress('ch8Score');
            Story.progress('ch8Vial');
            if (typeof UI !== 'undefined') UI.toast('맞춘 악보와 돌아온 기억을 얻었습니다', '#ffd6a0');
          } });
        } else {
          Story.progress('ch8Score'); Story.progress('ch8Vial');
        }
        return true;
      }
      if (st.ch8Score) {
        say(st.revealed && st.revealed.ch8 ? '「외할아버지께 — 유준」. 헌정란이 손끝에 닿습니다' : '두 장의 악보가 맞물려 있습니다', '#ffd6a0');
      } else {
        say('종루의 악보대입니다. 아직 두 장의 종이를 맞출 때가 아닙니다', '#c8d8e8');
      }
      return true;
    }
    if (sp.id === 'buyerCar') {
      if (ch === 8 && !st.ch8Buyer && st.ch8Score) {
        if (typeof Cutscene !== 'undefined') {
          Cutscene.play('ch8refuse', { after: () => { Story.progress('ch8Buyer'); } });
        } else Story.progress('ch8Buyer');
        return true;
      }
      if (st.ch8Buyer) say('매수인의 차는 이미 마을을 떠났습니다', '#ffe9b8');
      else say('아직 매수인의 차가 오지 않았습니다', '#c8d8e8');
      return true;
    }
    /* ---------------- 3단계 — 9~12장 이야기 지점 ---------------- */
    if (sp.id === 'emptyChair') {
      if (ch === 9 && !st.emptyChair) {
        if (Story.progress('emptyChair')) {
          this.addFloat(sp.x, sp.y - 96, '빈 의자', '#ffe6a0', 16);
          this.addSparkle(sp.x, sp.y - 40, '#ffe6a0', 22);
          Sound.play('story');
        }
        return true;
      }
      if (st.emptyChair) say('빈 의자에 바람이 앉았다 갑니다. 나무가 조용히 기다립니다', '#ffe6a0');
      else say('나무 아래 의자 하나를 놓을 수 있을 것 같습니다', '#ffe9b8');
      return true;
    }
    if (sp.id === 'workbench') {
      if (ch === 10 && !st.tunerNote) {
        if (Story.progress('tunerNote')) {
          this.addFloat(sp.x, sp.y - 92, '낮은 한 음', '#c8b8ff', 16);
          this.addSparkle(sp.x, sp.y - 40, '#c8b8ff', 22);
          Sound.play('guitar');
        }
        return true;
      }
      say(st.tunerNote ? '작업대의 기타 몸통이 아직 낮게 울립니다' : '조율사의 작업대입니다. 기타 한 대가 걸려 있습니다', '#c8b8ff');
      return true;
    }
    if (sp.id === 'returnShip') {
      if (ch === 9 && !st.ch9Complete && !st.farewellTide) {
        Story.progress('farewellTide');
        this.addFloat(sp.x, sp.y - 100, '돌아오는 배', '#9bd8df', 15);
        this.addSparkle(sp.x, sp.y - 40, '#9bd8df', 22);
        say('순덕이 새 배 뱃머리에 손을 얹습니다 — 첫 출항입니다', '#9bd8df');
        return true;
      }
      say(st.farewellTide ? '「돌아오는 배」가 안개 너머로 나갔습니다' : '부두에 배 한 척이 정박해 있습니다', '#9bd8df');
      return true;
    }
    if (sp.id === 'homeMailbox') {
      if (ch === 12 && !st.firstLetter) {
        if (!st.firstFire) { say('아직 첫불을 피우지 않았습니다 — 광장 모닥불부터', '#ffe9b8'); return true; }
        if (typeof Cutscene !== 'undefined') {
          Cutscene.play('ch12letter', { after: () => { Story.progress('firstLetter'); } });
        } else Story.progress('firstLetter');
        return true;
      }
      say(st.firstLetter ? '우편함이 비었습니다. 마른 단풍잎 한 장이 손안에 있습니다' : '오두막 우편함입니다. 아직 새 편지가 없습니다', '#ffd6a0');
      return true;
    }
    if (sp.id === 'sluice') {
      if (ch === 2 && !st.sluice) {
        if (!(st.pieces && st.pieces.water)) {
          say('수문이 잠겨 있습니다 — 물빛의 멜로디가 먼저 필요합니다', '#8fd8ff');
          return true;
        }
        Story.flag('sluice');
        this.addFloat(sp.x, sp.y - 96, '수문이 열려요', '#8fd8ff', 15);
        say('낮은 박을 들려주자 수문이 하나씩 열립니다 — 잠긴 밭이 숨을 고릅니다', '#8fd8ff');
        Sound.play('enhance');
        this.addSparkle(sp.x, sp.y - 40, '#8fd8ff', 26);
      } else if (st.sluice) {
        say('열린 수문으로 물이 천천히 빠져나갑니다', '#8fd8ff');
      } else {
        say('아래 밭으로 물이 넘치는 수문입니다', '#8fd8ff');
      }
      return true;
    }
    return false;
  },

  /* ---------------- 4단계: 모닥불 ---------------- */
  nearCampfire() {
    const p = this.player;
    if (p.dead) return null;
    const cf = MAPS[p.mapId].campfire;
    if (!cf) return null;
    return (Math.abs(p.x - cf.x) < 92 && Math.abs(p.y - cf.y) < 50) ? cf : null;
  },

  /** 수호 단풍나무 — 제6장 악보 발견 지점 */
  nearGuardian() {
    const p = this.player;
    if (!p || p.dead) return null;
    const gd = MAPS[p.mapId].guardian;
    if (!gd) return null;
    return (Math.abs(p.x - gd.x) < 88 && Math.abs(p.y - gd.y) < 50) ? gd : null;
  },

  /* 모닥불 열기 — 1장/6장 도입 컷신을 먼저 보여 주고 대화창을 연다 */
  tryCampfire() {
    if (!this.nearCampfire()) return false;
    /* 3단계 — 제12장 첫불: 장작에 실제로 불이 붙는 연출 */
    const st = (typeof Story !== 'undefined') ? Story.state() : null;
    if (st && st.ch === 12 && !st.firstFire) {
      if (typeof Cutscene !== 'undefined') {
        Cutscene.play('ch12fire', { after: () => { Story.progress('firstFire'); UI.openCampfire(); } });
      } else {
        Story.progress('firstFire'); UI.openCampfire();
      }
      return true;
    }
    if (typeof Story !== 'undefined' && typeof Cutscene !== 'undefined' && Cutscene.autoStart) {
      const scene = Story.beginCampfireCutscene();
      if (scene) {
        const after = scene === 'ch6'
          ? () => { Story.startCh6(); UI.openCampfire(); }
          : scene === 'ch7'
            ? () => { Story.startCh7(); UI.openCampfire(); }
            : () => { UI.openCampfire(); };
        Cutscene.play(scene, { after });
        return true;
      }
    }
    UI.openCampfire();
    return true;
  },

  /* 첫 입력에서 프롤로그 컷신을 연다 (새 게임 한정) */
  tryPrologue() {
    if (!this.prologuePending || !this.player) return false;
    this.prologuePending = false;
    if (typeof Cutscene === 'undefined') return false;
    return Cutscene.play('prologue');
  },

  nearQuestBoard() {
    const p = this.player;
    if (!p || p.dead) return null;
    const board = MAPS[p.mapId].questBoard;
    if (!board) return null;
    return (Math.abs(p.x - board.x) < 70 && Math.abs(p.y - board.y) < 48) ? board : null;
  },

  /* ---------------- 3번: 내 집 · 텃밭 ---------------- */
  /** 텃밭 칸 앞이면 그 인덱스, 아니면 -1 */
  nearHomePlot() {
    const map = MAPS[this.player.mapId];
    if (map.id !== 'my_home' || !map.home) return -1;
    const p = this.player;
    const plots = map.home.plots || [];
    for (let i = 0; i < plots.length; i++) {
      if (Math.abs(p.x - plots[i].x) < 44 && Math.abs(p.y - plots[i].y) < 42) return i;
    }
    return -1;
  },

  /** 집 안 트로피 선반 앞인가 */
  nearTrophyShelf() {
    const map = MAPS[this.player.mapId];
    if (map.id !== 'home_room' || !map.homeRoom || !map.homeRoom.shelf) return false;
    const sh = map.homeRoom.shelf;
    return Math.abs(this.player.x - sh.x) < 140 && Math.abs(this.player.y - map.groundY) < 70;
  },

  /** 집 안 가구 앞이면 슬롯 id */
  nearHomeFurniture() {
    const map = MAPS[this.player.mapId];
    if (map.id !== 'home_room' || !map.homeRoom || !map.homeRoom.slots) return null;
    const slots = map.homeRoom.slots;
    for (const slot of HOME_SLOTS) {
      const pos = slots[slot.id];
      if (pos && Math.abs(this.player.x - pos.x) < 70) return slot.id;
    }
    return null;
  },

  /** 선반 앞에서 F — 전시한 보스 트로피가 한 마디 한다 */
  trophyTalk() {
    const p = this.player;
    const list = Trophy.list(p).filter(t => t.unlocked);
    if (!list.length) {
      UI.toast('아직 전시할 트로피가 없어요 — 보스를 잡아 보세요', '#ffd9a0');
      Sound.play('deny');
      return false;
    }
    this.trophyIdx = ((this.trophyIdx || 0) + 1) % list.length;
    const t = list[this.trophyIdx];
    UI.toast(`${t.name} — ${t.line} (${t.bonusText})`, t.color);
    this.addSparkle(p.x, p.y - 60, t.color, 12);
    if (p.home && !p.home.seen.includes(t.id)) p.home.seen.push(t.id);
    Sound.play('select');
    this.saveGame();
    return true;
  },

  /* ---------------- 3단계: 채집 ---------------- */
  nearGather(maxDist) {
    const p = this.player;
    if (p.dead) return null;
    const md = maxDist || 48;
    return this.gathers.find(g =>
      g.ready && Math.abs(g.x - p.x) < md && Math.abs(g.y - p.y) < 40) || null;
  },

  gather(g) {
    if (!g || !g.ready) return false;
    const p = this.player;
    const info = MATERIALS[g.kind];
    if (!info) return false;
    const n = Math.random() < 0.25 ? 2 : 1;
    p.addMat(g.kind, n);
    g.ready = false;
    g.timer = g.respawn;
    this.recordMaterialDex(g.kind);
    if (typeof QuestSystem !== 'undefined') QuestSystem.event('gather', g.kind, n);
    if (typeof Story !== 'undefined') Story.onGather(g.kind);
    Sound.play('gather');
    this.addSparkle(g.x, g.y - 22, info.color, 14);
    this.addFloat(g.x, g.y - 58, `${info.name} +${n}`, info.color, 14);
    UI.toast(`${info.name} ${n}개 채집 (보유 ${p.matCount(g.kind)})`, info.color);
    this.saveGame();
    return true;
  },

  /* ---------------- 3단계: 낚시 ---------------- */
  fishingZone() {
    const map = MAPS[this.player.mapId];
    const f = map.fishing;
    const p = this.player;
    if (!f || p.dead) return null;
    if (p.y < f.y - 10 || p.y > f.y + 12) return null;
    if (p.x < f.x || p.x > f.x + f.w) return null;
    return f;
  },

  startFishing() {
    const f = this.fishingZone();
    if (!f) {
      UI.toast('부두 위에서만 낚시할 수 있어요', '#ffd9a0');
      return false;
    }
    const st = this.fish;
    if (st.state !== 'idle') return false;
    const p = this.player;
    const toward = (f.waterX + f.waterW / 2) - p.x;
    const dir = toward >= 0 ? 1 : -1;
    p.vx = 0;
    p.facing = dir;
    st.state = 'cast';
    st.t = 0;
    st.result = null;
    st.perfect = false;
    st.bobX = clamp(p.x + dir * 96, f.waterX + 46, f.waterX + f.waterW - 46);
    st.bobY = f.bobberY;
    Sound.play('cast');
    UI.toast('찌를 던졌어요 — 입질이 오면 F / 클릭!', '#cfeaff');
    return true;
  },

  updateFishing(dt) {
    const st = this.fish;
    st.t += dt;
    if (st.state === 'cast') {
      if (st.t >= 0.45) {
        st.state = 'wait';
        st.t = 0;
        st.waitT = 0.9 + Math.random() * 1.9;
        this.addEffect({ type: 'splash', x: st.bobX, y: st.bobY, life: 0.45, maxLife: 0.45 });
        Sound.play('splash');
      }
    } else if (st.state === 'wait') {
      st.waitT -= dt;
      if (st.waitT <= 0) {
        st.state = 'bite';
        st.t = 0;
        st.biteT = st.biteWindow;
        this.addFloat(st.bobX, st.bobY - 44, '!', '#ffe06a', 26);
        this.addEffect({ type: 'splash', x: st.bobX, y: st.bobY, life: 0.4, maxLife: 0.4 });
        this.addSparkle(st.bobX, st.bobY - 10, '#e8fbff', 10);
        Sound.play('bite');
        this.shake(2);
      }
    } else if (st.state === 'bite') {
      st.biteT -= dt;
      if (st.biteT <= 0) {
        st.state = 'miss';
        st.t = 0;
        st.biteT = 0;
        Sound.play('miss');
        UI.toast('놓쳤어요! 다시 던져 보세요', '#ffb3b3');
      }
    } else if (st.state === 'miss' || st.state === 'reel') {
      if (st.t >= (st.state === 'reel' ? 0.45 : 0.6)) {
        st.state = 'idle';
        st.t = 0;
        st.result = null;
        this.saveGame();
      }
    }
  },

  /** F: 입질 중이면 낚아채고, 던져 둔 상태면 거둔다 */
  interactFishing() {
    const st = this.fish;
    if (st.state === 'idle') return false;
    if (st.state === 'bite') { this.hookFish(); return true; }
    st.state = 'idle';
    st.t = 0;
    st.result = null;
    Sound.play('select');
    UI.toast('낚싯대를 거뒀어요', '#dcefff');
    return true;
  },

  hookFish() {
    const st = this.fish;
    if (st.state !== 'bite') return false;
    const k = 1 - st.biteT / st.biteWindow;
    /* 입질 직후 빠르게 낙으면 PERFECT (게이지 앞구간) — 늦으면 성공만 */
    const perfect = k <= 0.45;
    const p = this.player;
    const id = rollFish(perfect, { mapId: p.mapId, hour: new Date().getHours() });
    const m = MATERIALS[id];
    st.perfect = perfect;
    st.result = id;
    st.state = 'reel';
    st.t = 0;
    p.addMat(id, 1);
    this.recordMaterialDex(id);
    if (typeof QuestSystem !== 'undefined') QuestSystem.event('fish', id, 1);
    Sound.play('catch');
    this.addEffect({ type: 'splash', x: st.bobX, y: st.bobY, life: 0.5, maxLife: 0.5 });
    this.addSparkle(st.bobX, st.bobY - 8, m.color, 14);
    if (perfect) {
      this.addFloat(st.bobX, st.bobY - 52, 'PERFECT!', '#ffe06a', 17);
      this.shake(2);
    }
    this.addFloat(p.x, p.y - 96, `${m.name} +1`, m.color, 15);
    UI.toast(`${m.name} 획득! (보유 ${p.matCount(id)})`, m.color);
    /* 2장: 잃어버린 악보가 물 위에 떠오른다 — 은동이가 달려가 물어 온다 */
    if (typeof Story !== 'undefined' && Story.wantsScore() && !this.drops.some(d => d.kind === 'score')) {
      this.drops.push(new Drop('score', st.bobX, st.bobY - 6, 0, 'water'));
      UI.toast('물 위에 악보가 반짝여요 — 은동이, 가져와!', '#8fd8ff');
      this.addSparkle(st.bobX, st.bobY - 10, '#8fd8ff', 16);
      Sound.play('piece');
    }
    this.saveGame();
    return true;
  },

  /* ---------------- 3단계: 제작 · 요리 ---------------- */
  craft(recipeId) {
    const r = RECIPES.find(x => x.id === recipeId);
    if (!r) return false;
    const p = this.player;
    /* 1장 첫 요리는 버섯 스튜 — 붕어구이는 2장 낚시 이후 */
    if (typeof UI !== 'undefined' && UI.recipeLocked && UI.recipeLocked(r)) {
      UI.toast('2장에서 낚시를 배우면 만들 수 있어요', '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    for (const k of Object.keys(r.mats)) {
      if (p.matCount(k) < r.mats[k]) {
        UI.toast('재료가 부족해요', '#ffb3b3');
        Sound.play('deny');
        return false;
      }
    }
    for (const k of Object.keys(r.mats)) {
      p.mats[k] -= r.mats[k];
      if (p.mats[k] <= 0) delete p.mats[k];
    }
    let label = r.name;
    if (r.out.food) {
      p.addFood(r.out.food, r.out.n || 1);
      label = `${FOODS[r.out.food].name} ${r.out.n || 1}개`;
    }
    if (r.out.item) {
      p.addItem(r.out.item, 1);
      label = ITEMS[r.out.item].name;
    }
    if (r.out.potion) {
      p.potions[r.out.potion] = (p.potions[r.out.potion] || 0) + (r.out.n || 1);
      label = `${r.out.potion === 'hp' ? 'HP' : 'MP'} 포션 ${r.out.n || 1}개`;
    }
    Sound.play('craft');
    if (typeof QuestSystem !== 'undefined') QuestSystem.event('craft', recipeId, 1);
    this.addSparkle(p.x, p.y - 50, '#ffe9a6', 20);
    this.addFloat(p.x, p.y - 92, '제작 완료!', '#ffe06a', 16);
    if (r.out.food === 'mushroom_stew') UI.toast('버섯 스튜 완성 · HP 40 회복', '#ffe9a6');
    else UI.toast(`제작 완료 — ${label}`, '#ffe9a6');
    UI.refresh();
    this.saveGame();
    return true;
  },

  useFood() {
    const p = this.player;
    const order = Object.keys(FOODS);
    const ids = Object.keys(p.foods)
      .filter(id => FOODS[id] && p.foods[id] > 0)
      .sort((a, b) => order.indexOf(a) - order.indexOf(b));
    if (!ids.length) {
      UI.toast('먹을 요리가 없어요 (K 제작)', '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    return this.eat(ids[0]);
  },

  eat(id) {
    const p = this.player;
    if (!p.eatFood(id, this)) return false;
    UI.refresh();
    this.saveGame();
    return true;
  },

  /* ---------------- 액션 ---------------- */
  usePotion(kind) {
    const used = this.player.usePotion(kind, this);
    if (used) {
      UI.refresh();
      this.saveGame();
    }
    return used;
  },

  enterPortal(pt) {
    if (this.transition) return;
    this.transition = { t: 0, dur: 0.5, target: pt, done: false };
    Sound.play('portal');
  },

  doMapSwitch(pt) {
    const p = this.player;
    p.mapId = pt.to;
    p.x = pt.tx;
    p.y = pt.ty;
    p.vx = 0; p.vy = 0;
    p.climbing = null;
    p.onGround = true;
    p.platform = null;
    p.invuln = 0.8;
    /* 3단계 — 도전당 1회 인연 효과 초기화 */
    p.bondShieldUsed = false;
    p.bondReviveUsed = false;
    p.critStreak = 0;
    p.critGuaranteed = 0;
    this.raid = null;
    this.buildMonsters();
    if (this.bossPeace) this.bossPeace[pt.to] = false;
    if (typeof Net !== 'undefined') Net.onMapChange(this);
    if (this.pet) this.pet.placeNear(this);
    const map = MAPS[p.mapId];
    this.camera.x = clamp(p.x - GAME_W / 2, 0, map.width - GAME_W);
    UI.toast(map.name, '#ffe9a6');
    UI.toast(map.hint, '#dcefff');
    const mapId = MAPS[p.mapId].id;
    if (typeof QuestSystem !== 'undefined') QuestSystem.event('visit', mapId);
    if (typeof Story !== 'undefined') Story.onMapVisit(mapId);
    /* 외전 다녀옴 표시 — 엔딩 후 모닥불 내레이션 분기 */
    if (mapId === 'highland') p.story.highland = true;
    /* 3-5 — 마을로 돌아오면 수호 단풍나무 1 → 2단계 개화 */
    if (mapId === 'town' && typeof Story !== 'undefined') {
      Story.onReturnBloom();
      Story.onReturnToTown();
    }
    if (mapId !== 'town') this.silhouettes = [];
    if (mapId === 'boss' || mapId === 'star_boss' || mapId === 'shipwreck' || mapId === 'sanctum') {
      this.bossIntro = 2.6;
      /* 보스 등장 컷인 */
      this.cutin = mapId === 'boss'
        ? { t: 0, dur: 2.9, key: 'cutin-kingslime', name: '킹슬라임', sub: '버섯 숲의 지배자', color: '#ffd06a', accent: '#ff8a6a' }
        : mapId === 'star_boss'
          ? { t: 0, dur: 2.9, key: 'cutin-arka', name: '별빛 수호자 아르카', sub: '별이 잠든 제단의 수호자', color: '#cfe4ff', accent: '#c8a8ff' }
          : mapId === 'sanctum'
            ? { t: 0, dur: 3.2, key: 'cutin-cronos', name: '시간의 수호자 크로노스', sub: '멈춘 시간의 성소를 지키는 자', color: '#ffe6a0', accent: '#8fa8ff' }
            : { t: 0, dur: 3.1, key: 'cutin-captain', name: '유령 선장 루카', sub: '난파된 해적선의 마지막 항해자', color: '#9bd8df', accent: '#627f9b' };
      this.critFlash = 0;
    }
    this.saveGame();
  },

  pickup(d) {
    const p = this.player;
    if (d.kind === 'meso') {
      p.meso += d.amount;
      Sound.play('coin');
      this.addFloat(d.x, d.y - 24, `+${d.amount}`, '#ffd84a', 13);
    } else if (d.kind === 'equip') {
      const it = ITEMS[d.itemId];
      p.addItem(d.itemId, 1);
      Sound.play('equip');
      const color = it.rare >= 2 ? '#ffd84a' : it.rare === 1 ? '#bfe8ff' : '#e8f4ff';
      UI.toast(`${it.rare >= 2 ? '★레어★ ' : ''}${it.name} 획득! (I 키로 장착)`, color);
      this.addFloat(d.x, d.y - 26, it.name, color, 13);
    } else if (d.kind === 'piece' || d.kind === 'score') {
      if (d.kind === 'score' && typeof Story !== 'undefined') {
        Story.onScoreFound();
        this.addFloat(d.x, d.y - 34, '잃어버린 악보', '#8fd8ff', 15);
      } else {
        const meta = MELODY_PIECES[d.itemId];
        if (meta) this.addFloat(d.x, d.y - 34, meta.short, meta.color, 14);
      }
      Sound.play('piece');
      this.addSparkle(d.x, d.y - 16, d.kind === 'score' ? '#8fd8ff' : '#ffe9a6', 16);
    } else if (d.kind === 'mat') {
      const m = MATERIALS[d.itemId];
      if (!m) return;
      p.addMat(d.itemId, d.amount || 1);
      Sound.play('select');
      this.addFloat(d.x, d.y - 24, `${m.name} +${d.amount || 1}`, m.color, 12);
      this.recordMaterialDex(d.itemId);
    } else {
      p.potions[d.kind]++;
      Sound.play('potion');
      this.addFloat(d.x, d.y - 24, d.kind === 'hp' ? 'HP 포션 +1' : 'MP 포션 +1', d.kind === 'hp' ? '#ff9aa6' : '#9cc8ff', 13);
    }
    this.addSparkle(d.x, d.y - 10, '#fff2b0', 6);
  },

  /** 은동이가 드롭을 물어 오면 호출 */
  collectByPet(d) {
    const i = this.drops.indexOf(d);
    if (i < 0) return false;
    this.drops.splice(i, 1);
    this.pickup(d);
    this.addFloat(d.x, d.y - 40, '은동이!', '#ffe9a6', 11);
    this.addSparkle(d.x, d.y - 12, '#fff2b0', 6);
    if (this.pet) this.pet.happy = 0.6;
    return true;
  },

  /* ---------------- 5단계 · 3-1단계: 직업 스킬 (R · T · Y) ---------------- */
  castJobSkill(slot) {
    const p = this.player;
    if (!p || p.dead || this.paused || this.transition) return false;
    if (this.fish.state !== 'idle') return false;
    const job = p.jobData;
    if (!job) {
      UI.toast(`Lv.${JOB_LEVEL}이 되면 전직해서 직업 스킬을 쓸 수 있어요 (J)`, '#ffd9a0');
      Sound.play('deny');
      return false;
    }
    /* 슬롯 3 = 3차 전직 궁극기(U) */
    const sk = (slot === 3) ? p.ultimateSkill : p.skillList[slot];
    if (!sk) {
      if (slot === 3) {
        if (p.job2 && typeof JOB3_LEVEL !== 'undefined' && p.level < JOB3_LEVEL) {
          UI.toast(`Lv.${JOB3_LEVEL} 3차 전직을 하면 U 궁극기가 열려요 (J)`, '#ffe6a0');
        } else if (p.job2) {
          UI.toast('J 키로 3차 전직을 하면 U 궁극기가 열려요', '#ffe6a0');
        } else {
          UI.toast('2차 전직 후 3차 전직을 하면 U 궁극기가 열려요 (J)', '#ffd9a0');
        }
        Sound.play('deny');
      } else if (slot === 2) {
        UI.toast(`Lv.${JOB2_LEVEL} 2차 전직을 하면 Y 키 스킬이 열려요 (J)`, '#ffd9a0');
        Sound.play('deny');
      }
      return false;
    }
    if ((p.jsCd[slot] || 0) > 0) {
      UI.toast(`${sk.name} 재사용까지 ${p.jsCd[slot].toFixed(1)}초`, '#8fc4ff');
      Sound.play('deny');
      return false;
    }
    if (p.mp < sk.mp) {
      UI.toast('MP가 부족해요', '#8fc4ff');
      Sound.play('deny');
      return false;
    }
    const map = MAPS[p.mapId];
    p.mp -= sk.mp;
    /* v40 — 이 스킬이 적에게 남기는 상태이상 (보스는 Monster.applyStatus에서 절반) */
    const inflict = sk.inflict || null;
    /* 장신구·2차 패시브의 쿨타임 감소를 적용한다 */
    p.jsCd[slot] = sk.cd * p.cdrMult;
    p.castFx = 0.45;
    p.attackTimer = 0;
    p.hitDone = true;
    /* v45 — 모든 스킬 시전에 공통으로 깔리는 발밑 룬·손끝 빛 */
    this.fxCastFlash(p, sk.color || '#bff2ff');

    if (sk.id === 'charge') {
      p.dashT = 0.26;
      p.dashHits = new Set();
      p.chargeInflict = inflict;
      p.invuln = Math.max(p.invuln, 0.32);
      Sound.play('dash');
      this.shake(3);
      this.addEffect({ type: 'wave', x: p.x, y: p.y - 40, life: 0.4, maxLife: 0.4, facing: p.facing });
      this.fxCharge(p);
      this.addFloat(p.x, p.y - 94, '돌진!', '#bff2ff', 17);
    } else if (sk.id === 'whirl') {
      const radius = 152, cy = p.y - 34;
      this.addEffect({ type: 'whirl', x: p.x, y: cy, life: 0.55, maxLife: 0.55, color: '#7fe8ff' });
      this.addEffect({ type: 'ring', x: p.x, y: p.y - 4, life: 0.5, maxLife: 0.5 });
      this.fxWhirl(p);
      Sound.play('skill');
      this.shake(8);
      this.addFloat(p.x, p.y - 96, '회전베기!', '#bff2ff', 18);
      for (const m of this.monsters) {
        if (m.state === 'dead') continue;
        if (Math.hypot(m.x - p.x, (m.y - m.h / 2) - cy) <= radius + m.w * 0.3) {
          m.takeDamage(Math.max(1, Math.round(p.atk * 2.3 * rand(0.94, 1.06))), p.x, 'skill', false, this, { knock: 3.0, step: 3, attr: 'physical', inflict });
        }
      }
    } else if (sk.id === 'rapid') {
      Sound.play('bow');
      this.addFloat(p.x, p.y - 92, '속사!', '#9ef0b8', 16);
      this.fxRapid(p);
      for (let i = 0; i < 5; i++) {
        const delay = i * 0.07;
        this.shots.push({
          kind: 'arrow', x: p.x + p.facing * (18 + 720 * delay), y: p.y - 38 + rand(-3, 3),
          vx: p.facing * 720, vy: rand(-26, 26), dmg: p.atk * 0.85,
          life: 1.1, delay, pierce: 0, hits: new Set(), facing: p.facing, big: false, attr: 'arrow', inflict
        });
      }
    } else if (sk.id === 'pierce') {
      Sound.play('bow');
      this.shake(4);
      this.addFloat(p.x, p.y - 94, '관통 화살!', '#ffe06a', 17);
      this.fxPierce(p);
      this.shots.push({
        kind: 'arrow', big: true, x: p.x + p.facing * 22, y: p.y - 40,
        vx: p.facing * 980, vy: 0, dmg: p.atk * 3.0,
        life: 1.6, delay: 0, pierce: 3, hits: new Set(), facing: p.facing, attr: 'arrow', inflict
      });
      this.addEffect({ type: 'wave', x: p.x + p.facing * 26, y: p.y - 46, life: 0.36, maxLife: 0.36, facing: p.facing });
    } else if (sk.id === 'teleport') {
      const fromX = p.x, fromY = p.y;
      p.x = clamp(p.x + p.facing * 235, 24, map.width - 24);
      p.vx = 0;
      p.invuln = Math.max(p.invuln, 0.6);
      p.teleFlash = 0.36;
      Sound.play('teleport');
      this.addEffect({ type: 'afterimage', x: fromX, y: fromY, life: 0.45, maxLife: 0.45, facing: p.facing });
      this.addEffect({ type: 'afterimage', x: p.x, y: p.y, life: 0.3, maxLife: 0.3, facing: p.facing });
      this.fxTeleport(fromX, fromY, p);
      this.addSparkle(fromX, fromY - 40, '#bff2ff', 12);
      this.addSparkle(p.x, p.y - 40, '#bff2ff', 14);
      this.addFloat(p.x, p.y - 96, '텔레포트!', '#bff2ff', 16);
    } else if (sk.id === 'elemental') {
      const tx = clamp(p.x + p.facing * 190, 40, map.width - 40);
      this.addEffect({ type: 'ring', x: p.x + p.facing * 40, y: p.y - 40, life: 0.35, maxLife: 0.35 });
      this.spawnZone({ x: tx, y: p.y, r: 96, dmg: p.atk * 3.0, delay: 0.45, magic: true, owner: 'player', inflict });
      this.fxElemental(p, tx);
      Sound.play('magic');
      this.addFloat(tx, p.y - 110, '원소 마법!', '#c8a8ff', 17);
    } else if (sk.id === 'judgment') {
      /* 나이트 — 심판의 일격: 성스러운 빛의 검을 내리친다 */
      const tx = clamp(p.x + p.facing * 96, 40, map.width - 40);
      this.fxJudgment(p, tx);
      Sound.play('holy');
      this.shake(9);
      this.critFlash = Math.max(this.critFlash, 0.2);
      this.addFloat(p.x, p.y - 104, '심판의 일격!', '#ffe6a0', 19);
      let hitAny = false;
      for (const m of this.monsters) {
        if (m.state === 'dead') continue;
        const dx = Math.abs(m.x - tx);
        const dy = Math.abs((m.y - m.h / 2) - (p.y - 34));
        if (dx <= 132 + m.w * 0.3 && dy <= 96) {
          m.takeDamage(Math.max(1, Math.round(p.atk * 3.4 * rand(0.95, 1.05))), tx, 'skill', false, this, { knock: 3.2, step: 3, attr: 'holy', inflict });
          this.addEffect({ type: 'holyCross', x: m.x, y: m.y - m.h / 2, life: 0.5, maxLife: 0.5, color: '#fff2c0' });
          hitAny = true;
        }
      }
      const heal = Math.round(p.maxHp * (hitAny ? 0.08 : 0.04));
      const before = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + heal);
      this.addEffect({ type: 'healWave', x: p.x, y: p.y - 6, life: 0.9, maxLife: 0.9, color: '#ffe6a0' });
      this.addFloat(p.x, p.y - 78, `+${Math.round(p.hp - before)} HP`, '#ffe6a0', 14);
    } else if (sk.id === 'arrow_rain') {
      /* 레인저 — 애로우 레인: 전방 하늘에서 화살비 */
      this.fxArrowRain(p);
      Sound.play('rain');
      this.shake(5);
      this.addFloat(p.x, p.y - 104, '애로우 레인!', '#bfffe0', 18);
      for (let i = 0; i < 12; i++) {
        const tx = clamp(p.x + p.facing * (70 + (i % 6) * 58 + rand(-12, 12)), 30, map.width - 30);
        this.spawnZone({
          x: tx, y: p.y, r: 42, dmg: p.atk * 1.15, delay: 0.34 + i * 0.055,
          magic: false, owner: 'player', color: '#bfffe0', inflict
        });
        this.addEffect({ type: 'arrowFall', x: tx, y: p.y - 230, life: 0.42, maxLife: 0.42, delay: 0.3 + i * 0.055, color: '#d8ffe8' });
      }
    } else if (sk.id === 'meteor') {
      /* 위자드 — 별빛 유성: 별이 떨어져 폭발한다 */
      const tx = clamp(p.x + p.facing * 205, 40, map.width - 40);
      this.fxMeteor(p, tx);
      Sound.play('meteor');
      this.shake(10);
      this.levelFlash = Math.max(this.levelFlash, 0.55);
      this.addFloat(tx, p.y - 124, '별빛 유성!', '#d8c4ff', 19);
      this.spawnZone({ x: tx, y: p.y, r: 118, dmg: p.atk * 4.0, delay: 0.55, magic: true, owner: 'player', inflict });
    } else if (sk.id === 'sanctuary') {
      this.castSanctuary(p, map, inflict);
    } else if (sk.id === 'tempest') {
      this.castTempest(p, inflict);
    } else if (sk.id === 'starlight') {
      this.castStarlight(p, map, inflict);
    }
    this.saveGame();
    return true;
  }
,
  /* ============================================================
     1단계(고도화) — 스킬 이펙트 다층 연출
       · 전사 돌진: 잔상 트레일 4겹 + 전방 충격파
       · 전사 회전베기: 다층 검기 아크 + 금빛/주황 스파크
       · 궁수 속사: 발사구 바람 소용돌이 + 다발 화살 잔상
       · 궁수 관통 화살: 빛줄기 빔 + 다중 충격 링
       · 마법사 텔레포트: 출발/도착 균열 룬 + 보라 잔상
       · 마법사 원소 마법: 시전/타격 마법진 + 빛기둥 + 파편
     ============================================================ */
  fxCharge(p) {
    const d = p.facing, y = p.y;
    /* 캐릭터 잔상 트레일 4겹 */
    for (let i = 0; i < 4; i++) {
      this.addEffect({
        type: 'dashTrail', x: p.x - d * (8 + i * 27), y,
        life: 0.34 - i * 0.03, maxLife: 0.34, facing: d, layer: i,
        color: i === 0 ? '#eaffff' : '#8fe8ff', delay: i * 0.03
      });
    }
    /* 전방 충격파 */
    this.addEffect({ type: 'shockRing', x: p.x + d * 42, y: y - 34, life: 0.32, maxLife: 0.32, r: 26, color: '#bff2ff' });
    this.addEffect({ type: 'shockRing', x: p.x + d * 74, y: y - 34, life: 0.38, maxLife: 0.38, r: 36, color: '#4fd0ff', delay: 0.05 });
    this.addEffect({ type: 'beam', x: p.x + d * 20, y: y - 34, len: 108, facing: d, life: 0.22, maxLife: 0.22, color: '#bff2ff' });
    for (let i = 0; i < 9; i++) {
      const ang = -0.5 + i * 0.13;
      this.addEffect({
        type: 'spark', x: p.x + d * 26, y: y - 34 + rand(-8, 8),
        vx: d * rand(140, 260) * Math.cos(ang), vy: rand(-130, 50),
        life: rand(0.22, 0.36), maxLife: 0.36, color: i % 3 ? '#7fe8ff' : '#ffffff', len: 9
      });
    }
    for (let i = 0; i < this.fxN(5); i++) {
      this.addEffect({ type: 'dust', x: p.x + rand(-10, 10), y: y - 2, life: 0.42, maxLife: 0.42, vx: -d * rand(30, 90), vy: rand(-50, -10) });
    }
    /* v45 — 출발 섬광 · 전방 빛살 · 앞으로 뻗는 속도선 */
    this.addEffect({ type: 'auraOrb', x: p.x - d * 8, y: y - 40, r: 30, color: '#d8f6ff', life: 0.3, maxLife: 0.3 });
    this.addEffect({ type: 'rayBurst', x: p.x + d * 34, y: y - 36, len: 62, rays: 12, color: '#bff2ff', core: '#ffffff', life: 0.28, maxLife: 0.28, spinRate: 1.3 });
    for (let i = 0; i < this.fxN(6); i++) {
      this.addEffect({
        type: 'shard', x: p.x - d * rand(8, 56), y: y - rand(22, 58), vx: -d * rand(190, 330), vy: rand(-30, 30),
        color: '#d8f6ff', len: rand(8, 15), wide: 2, rot: 0.08, life: rand(0.16, 0.28), maxLife: 0.28
      });
    }
  },
  fxWhirl(p) {
    const cy = p.y - 34;
    /* 다층 검기 아크 3겹 */
    for (let i = 0; i < 3; i++) {
      this.addEffect({
        type: 'bladeArc', x: p.x, y: cy, life: 0.5, maxLife: 0.5,
        r: 76 + i * 26, color: ['#ffffff', '#a8f0ff', '#4fd0ff'][i], sweep: 2.4 - i * 0.2, delay: i * 0.055
      });
    }
    /* 금빛/주황 스파크 16방사 */
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      this.addEffect({
        type: 'spark', x: p.x + Math.cos(a) * 30, y: cy + Math.sin(a) * 18,
        vx: Math.cos(a) * rand(130, 260), vy: Math.sin(a) * rand(60, 140) - 30,
        life: rand(0.24, 0.42), maxLife: 0.42, color: i % 3 === 0 ? '#ffffff' : (i % 3 === 1 ? '#a8f0ff' : '#4fd0ff'), len: 10
      });
    }
    this.addEffect({ type: 'shockRing', x: p.x, y: p.y - 6, life: 0.5, maxLife: 0.5, r: 62, color: '#8fe8ff' });
    this.addEffect({ type: 'shockRing', x: p.x, y: p.y - 6, life: 0.54, maxLife: 0.54, r: 98, color: '#4fd0ff', delay: 0.07 });
    /* v45 — 비대칭 회전 검날 + 중심 섬광 + 하늘빛 파편 (아크만 있던 실루엣을 넓힌다) */
    this.addEffect({ type: 'bladeFan', x: p.x, y: cy, r: 92, color: '#8fe8ff', life: 0.5, maxLife: 0.5, spin: rand(0, 2) });
    this.addEffect({ type: 'rayBurst', x: p.x, y: cy, len: 52, rays: 14, color: '#d8f6ff', core: '#ffffff', life: 0.3, maxLife: 0.3, spinRate: 1.6 });
    this.fxShards(p.x, cy, 8, '#a8f0ff', 260);
    this.addImpact(p.x, p.y, 'physical', true);
  },
  fxRapid(p) {
    const mx = p.x + p.facing * 26, my = p.y - 38;
    this.addEffect({ type: 'windSpiral', x: mx, y: my, life: 0.52, maxLife: 0.52, facing: p.facing });
    this.addEffect({ type: 'shockRing', x: mx, y: my, life: 0.24, maxLife: 0.24, r: 14, color: '#c8ffe8', thin: true });
    /* 5발 순서대로 다발 화살 잔상 */
    for (let i = 0; i < 5; i++) {
      this.addEffect({
        type: 'arrowStreak', x: mx + p.facing * (i * 4), y: my + rand(-4, 4), facing: p.facing,
        life: 0.34, maxLife: 0.34, delay: i * 0.07, color: '#bfffe0'
      });
    }
    for (let i = 0; i < 6; i++) {
      this.addEffect({
        type: 'spark', x: mx, y: my + rand(-6, 6),
        vx: p.facing * rand(150, 300), vy: rand(-70, 70),
        life: rand(0.18, 0.3), maxLife: 0.3, color: i % 2 ? '#ffffff' : '#a8ffd2', len: 8
      });
    }
    /* v45 — 발사구 섬광 · 다발 궤적을 잇는 바람 빗금 */
    this.addEffect({ type: 'rayBurst', x: mx + p.facing * 12, y: my, len: 34, rays: 8, color: '#bfffe0', core: '#ffffff', life: 0.22, maxLife: 0.22, spinRate: 1.8 });
    for (let i = 0; i < this.fxN(4); i++) {
      this.addEffect({
        type: 'shard', x: mx + p.facing * rand(0, 40), y: my + rand(-8, 8), vx: p.facing * rand(260, 420), vy: rand(-40, 40),
        color: '#d8ffe8', len: rand(8, 13), wide: 1.8, rot: 0.02, life: rand(0.16, 0.26), maxLife: 0.26
      });
    }
  },
  fxPierce(p) {
    const mx = p.x + p.facing * 24, my = p.y - 40;
    this.addEffect({ type: 'beam', x: mx, y: my, len: 470, facing: p.facing, life: 0.4, maxLife: 0.4, color: '#ffe9a0', big: true });
    for (let i = 0; i < 3; i++) {
      this.addEffect({
        type: 'shockRing', x: mx + p.facing * (90 + i * 130), y: my,
        life: 0.42, maxLife: 0.42, r: 22 + i * 8, color: i === 0 ? '#fff6d8' : '#ffe06a', delay: i * 0.045
      });
    }
    for (let i = 0; i < 8; i++) {
      this.addEffect({
        type: 'spark', x: mx, y: my + rand(-8, 8),
        vx: p.facing * rand(180, 340), vy: rand(-90, 90),
        life: rand(0.2, 0.34), maxLife: 0.34, color: i % 2 ? '#fffbe6' : '#ffe06a', len: 10
      });
    }
    /* v45 — 빔 안쪽 백색 심 + 사거리 끝 섬광 + 궤도 파편 */
    this.addEffect({ type: 'beam', x: mx, y: my, len: 470, facing: p.facing, life: 0.3, maxLife: 0.3, color: '#ffffff', thin: true });
    this.addEffect({ type: 'rayBurst', x: mx + p.facing * 12, y: my, len: 40, rays: 10, color: '#ffe06a', core: '#ffffff', life: 0.24, maxLife: 0.24 });
    this.addEffect({ type: 'rayBurst', x: clamp(mx + p.facing * 420, 10, 4000), y: my, len: 30, rays: 8, color: '#fff6d8', core: '#ffffff', life: 0.3, maxLife: 0.3, delay: 0.04 });
    for (let i = 0; i < this.fxN(7); i++) {
      this.addEffect({
        type: 'shard', x: mx + p.facing * rand(40, 300), y: my + rand(-10, 10), vx: p.facing * rand(120, 260), vy: rand(-110, 110),
        color: '#fff6d8', len: rand(6, 11), wide: 2, rot: rand(-4, 4), life: rand(0.2, 0.36), maxLife: 0.36
      });
    }
  },
  fxTeleport(fromX, fromY, p) {
    /* 이동 경로의 보라 잔상 3겹 */
    for (let i = 1; i <= 3; i++) {
      this.addEffect({
        type: 'dashTrail', x: fromX + (p.x - fromX) * (i / 4), y: fromY,
        life: 0.36, maxLife: 0.36, facing: p.facing, layer: 2 - i,
        color: '#c8a8ff', delay: i * 0.035
      });
    }
    /* 출발/도착 공간 균열 룬 */
    this.addEffect({ type: 'rift', x: fromX, y: fromY - 36, life: 0.5, maxLife: 0.5, color: '#bff2ff', spin: 0.4 });
    this.addEffect({ type: 'rift', x: p.x, y: p.y - 36, life: 0.56, maxLife: 0.56, color: '#c8a8ff', delay: 0.05, spin: 1.1 });
    for (let i = 0; i < 10; i++) {
      this.addEffect({
        type: 'spark', x: p.x + rand(-14, 14), y: p.y - 50 + rand(-20, 20),
        vx: rand(-60, 60), vy: rand(-160, -40),
        life: rand(0.3, 0.5), maxLife: 0.5, color: i % 2 ? '#e8ffff' : '#c8a8ff', len: 7
      });
    }
    /* v45 — 출발/도착의 룬 링과 하늘빛 파편 (균열과 함께 공간이 '닫히는' 느낌) */
    this.addEffect({ type: 'runeRing', x: fromX, y: fromY - 6, r: 46, color: '#8fe8ff', life: 0.44, maxLife: 0.44, dir: -1, fadeIn: true });
    this.addEffect({ type: 'runeRing', x: p.x, y: p.y - 6, r: 52, color: '#bff2ff', life: 0.5, maxLife: 0.5, delay: 0.05 });
    this.addEffect({ type: 'auraOrb', x: p.x, y: p.y - 40, r: 30, color: '#bff2ff', life: 0.34, maxLife: 0.34 });
    this.fxShards(fromX, fromY - 38, 5, '#bff2ff', 200);
    this.fxShards(p.x, p.y - 38, 7, '#d8f6ff', 240);
  },
  fxElemental(p, tx) {
    /* 시전 위치 + 타격 위치 회전 마법진 */
    this.addEffect({ type: 'magicCircle', x: p.x, y: p.y - 6, life: 0.42, maxLife: 0.42, r: 40, color: '#c8a8ff' });
    this.addEffect({ type: 'magicCircle', x: tx, y: p.y - 6, life: 0.9, maxLife: 0.9, r: 66, color: '#bff2ff', delay: 0.05, spin: 0.6 });
    /* 시전 → 타격으로 흐르는 마법 파편 */
    for (let i = 0; i < 10; i++) {
      const t2 = i / 9;
      this.addEffect({
        type: 'spark', x: p.x + (tx - p.x) * t2, y: p.y - 42 - Math.sin(t2 * Math.PI) * 26,
        vx: (tx - p.x) * 2.2, vy: rand(-40, 20),
        life: 0.32 + t2 * 0.22, maxLife: 0.54,
        color: i % 3 ? '#c8a8ff' : '#bff2ff', len: 8, delay: t2 * 0.18
      });
    }
    /* v45 — 시전/착지 룬 링 + 착지 섬광 + 유리빛 파편 */
    this.addEffect({ type: 'runeRing', x: p.x, y: p.y - 6, r: 44, color: '#d8e8ff', life: 0.44, maxLife: 0.44, fadeIn: true });
    this.addEffect({ type: 'runeRing', x: tx, y: p.y - 6, r: 74, color: '#a8e4ff', life: 0.8, maxLife: 0.8, delay: 0.18, dir: -1 });
    this.addEffect({ type: 'rayBurst', x: tx, y: p.y - 30, len: 60, rays: 12, color: '#a8e4ff', core: '#ffffff', life: 0.3, maxLife: 0.3, delay: 0.42 });
    this.fxShards(tx, p.y - 26, 8, '#c8e4ff', 240);
  },
  /* ============================================================
     3-1단계 — 2차 전직 스킬 이펙트
       · 나이트 심판의 일격: 성광 빛기둥 + 십자 검기 + 금빛 파편
       · 레인저 애로우 레인: 사격 자세 + 하늘 화살 예고 + 바람 소용돌이
       · 위자드 별빛 유성: 별자리 문양 + 낙하 유성 꼬리 + 착지 마법진
     ============================================================ */
  fxJudgment(p, tx) {
    const cy = p.y - 34;
    /* 내리치는 순간 — 하늘에서 번지는 성광 */
    this.addEffect({ type: 'pillar', x: tx, y: p.y, life: 1.15, maxLife: 1.15, color: '#ffe6a0' });
    this.addEffect({ type: 'holyCross', x: tx, y: cy, life: 0.85, maxLife: 0.85, color: '#fff6d8', big: true });
    this.addEffect({ type: 'shockRing', x: tx, y: p.y - 6, life: 0.62, maxLife: 0.62, r: 96, color: '#ffe6a0' });
    this.addEffect({ type: 'shockRing', x: tx, y: p.y - 6, life: 0.7, maxLife: 0.7, r: 142, color: '#fff2c0', delay: 0.08 });
    this.addEffect({ type: 'magicCircle', x: tx, y: p.y - 6, life: 0.8, maxLife: 0.8, r: 78, color: '#ffe6a0', spin: 0.5 });
    /* 내리치는 검날 — 위에서 아래로 내려꽂히는 빛 */
    this.addEffect({ type: 'fallBlade', x: tx, y: p.y - 30, life: 0.42, maxLife: 0.42, color: '#fff6d8', big: true });
    for (let i = 0; i < 16; i++) {
      const a = -Math.PI / 2 + (i / 16) * Math.PI * 2;
      this.addEffect({
        type: 'spark', x: tx + Math.cos(a) * 26, y: p.y - 20 + Math.sin(a) * 12,
        vx: Math.cos(a) * rand(120, 260), vy: Math.sin(a) * rand(80, 180) - 60,
        life: rand(0.3, 0.55), maxLife: 0.55, color: i % 3 ? '#ffe6a0' : '#ffffff', len: 10
      });
    }
    this.addSparkle(tx, cy, '#fff6d8', 20);
    this.addImpact(tx, p.y, 'holy', true);
    /* v45 — 내리치는 순간의 십자 섬광 + 성광 룬 + 떨어지는 빛파편 */
    this.addEffect({ type: 'rayBurst', x: tx, y: cy, len: 78, rays: 16, color: '#fff2c0', core: '#ffffff', life: 0.4, maxLife: 0.4, spinRate: 0.4 });
    this.addEffect({ type: 'runeRing', x: tx, y: p.y - 6, r: 88, color: '#ffe6a0', life: 0.9, maxLife: 0.9, dir: -1, fadeIn: true });
    for (let i = 0; i < this.fxN(8); i++) {
      this.addEffect({
        type: 'shard', x: tx + rand(-16, 16), y: p.y - rand(120, 20), vx: rand(-40, 40), vy: rand(180, 320),
        color: i % 2 ? '#fff6d8' : '#d8f6ff', len: rand(8, 13), wide: 2.4, rot: 1.57, life: rand(0.3, 0.5), maxLife: 0.5
      });
    }
  },
  fxArrowRain(p) {
    const mx = p.x + p.facing * 30, my = p.y - 44;
    this.addEffect({ type: 'windSpiral', x: mx, y: my, life: 0.6, maxLife: 0.6, facing: p.facing });
    this.addEffect({ type: 'shockRing', x: mx, y: my, life: 0.3, maxLife: 0.3, r: 16, color: '#bfffe0', thin: true });
    /* 하늘에 뜨는 조준 표식 */
    for (let i = 0; i < 5; i++) {
      this.addEffect({
        type: 'shockRing', x: p.x + p.facing * (90 + i * 66), y: p.y - 96,
        life: 0.55, maxLife: 0.55, r: 10, color: '#bfffe0', thin: true, delay: 0.06 * i
      });
    }
    for (let i = 0; i < 10; i++) {
      this.addEffect({
        type: 'spark', x: mx, y: my + rand(-8, 8),
        vx: p.facing * rand(140, 300), vy: rand(-160, -40),
        life: rand(0.2, 0.4), maxLife: 0.4, color: i % 2 ? '#ffffff' : '#bfffe0', len: 8
      });
    }
    /* v45 — 바람 고리 + 하늘로 뻗는 조준 빛기둥 */
    this.addEffect({ type: 'runeRing', x: mx, y: my, r: 30, color: '#bfffe0', life: 0.4, maxLife: 0.4, dir: -1, fadeIn: true });
    this.addEffect({ type: 'pillar', x: mx, y: p.y, life: 0.4, maxLife: 0.4, color: '#bfffe0', thin: true });
    this.fxShards(mx, my, 5, '#d8ffe8', 200);
  },
  fxMeteor(p, tx) {
    /* 시전 — 발밑 별자리 문양 */
    this.addEffect({ type: 'magicCircle', x: p.x, y: p.y - 6, life: 0.6, maxLife: 0.6, r: 52, color: '#d8c4ff' });
    /* 낙하 — 위에서 떨어지는 유성과 꼬리 */
    this.addEffect({ type: 'meteorFall', x: tx - p.facing * 120, y: p.y - 300, vx: p.facing * 120, vy: 620, life: 0.5, maxLife: 0.5, targetY: p.y - 20, color: '#e8d8ff' });
    this.addEffect({ type: 'magicCircle', x: tx, y: p.y - 6, life: 0.9, maxLife: 0.9, r: 96, color: '#d8c4ff', delay: 0.25, spin: 0.8 });
    for (let i = 0; i < 12; i++) {
      this.addEffect({
        type: 'spark', x: tx + rand(-30, 30), y: p.y - 220 - rand(0, 90),
        vx: rand(-40, 40), vy: rand(180, 320), delay: rand(0, 0.22),
        life: rand(0.3, 0.55), maxLife: 0.55, color: i % 2 ? '#d8c4ff' : '#ffffff', len: 12
      });
    }
    /* v45 — 시전 룬 + 낙하 궤도의 별가루 + 착지 예고 섬광 */
    this.addEffect({ type: 'runeRing', x: p.x, y: p.y - 6, r: 58, color: '#d8e8ff', life: 0.6, maxLife: 0.6, fadeIn: true });
    this.addEffect({ type: 'runeRing', x: tx, y: p.y - 6, r: 96, color: '#c8d8ff', life: 0.95, maxLife: 0.95, delay: 0.2, dir: -1 });
    for (let i = 0; i < this.fxN(7); i++) {
      this.addEffect({
        type: 'shard', x: tx + rand(-26, 26), y: p.y - rand(150, 260), vx: rand(-30, 30), vy: rand(200, 360),
        color: i % 2 ? '#e8e8ff' : '#ffffff', len: rand(8, 14), wide: 2.2, rot: 1.4, life: rand(0.3, 0.5), maxLife: 0.5, delay: rand(0, 0.2)
      });
    }
  },
  /* ============================================================
     3차 전직 궁극기 (U)
       · 팔라딘 천상의 심판: 성광 기둥 + 다중 충격 링 + 회복/무적
       · 보우마스터 폭풍의 화살: 18발 폭풍 연사 + 바람 궤적
       · 아크메이지 성좌 강림: 별 다섯 개 연속 낙하 폭발
     ============================================================ */
  castSanctuary(p, map, inflict) {
    const cy = p.y - 40;
    const radius = 300;
    Sound.play('holy');
    p.invuln = Math.max(p.invuln, 1.5);
    this.addEffect({ type: 'pillar', x: p.x, y: p.y, life: 1.6, maxLife: 1.6, color: '#fff2c0' });
    this.addEffect({ type: 'holyCross', x: p.x, y: cy, life: 1.0, maxLife: 1.0, color: '#fffbe6', big: true });
    this.addEffect({ type: 'magicCircle', x: p.x, y: p.y - 6, life: 0.9, maxLife: 0.9, r: 96, color: '#ffe6a0' });
    for (let i = 0; i < 3; i++) {
      this.addEffect({ type: 'shockRing', x: p.x, y: p.y - 6, life: 0.6, maxLife: 0.6, r: 90 + i * 40, color: i % 2 ? '#fff2c0' : '#ffe06a', delay: i * 0.09 });
    }
    this.addEffect({ type: 'healWave', x: p.x, y: p.y - 6, life: 1.2, maxLife: 1.2, color: '#fff2c0' });
    this.addEffect({ type: 'shockRing', x: p.x, y: p.y - 6, life: 1.8, maxLife: 1.8, r: 210, color: '#fff2c0', thin: true });
    this.addEffect({ type: 'auraOrb', x: p.x, y: cy, r: 64, color: '#ffe6a0', life: 1.4, maxLife: 1.4 });
    for (let i = 0; i < 18; i++) {
      this.addEffect({
        type: 'spark', x: p.x + rand(-40, 40), y: p.y - rand(10, 90),
        vx: rand(-80, 80), vy: rand(-260, -70),
        life: rand(0.4, 0.8), maxLife: 0.8, color: i % 2 ? '#ffffff' : '#ffe6a0', len: 10
      });
    }
    let hits = 0;
    /* v45 — 심판의 룬 + 중심 섬광 + 성광 파편 + 위로 피어오르는 십자 */
    this.addEffect({ type: 'runeRing', x: p.x, y: p.y - 6, r: 104, color: '#fff2c0', life: 1.1, maxLife: 1.1, dir: -1, fadeIn: true });
    this.addEffect({ type: 'rayBurst', x: p.x, y: cy, len: 96, rays: 16, color: '#fff2c0', core: '#ffffff', life: 0.5, maxLife: 0.5, spinRate: 0.3 });
    this.addEffect({ type: 'holyCross', x: p.x, y: cy - 46, life: 1.1, maxLife: 1.1, color: '#fffbe6', big: true, delay: 0.18 });
    for (let i = 0; i < this.fxN(10); i++) {
      this.addEffect({
        type: 'shard', x: p.x + rand(-70, 70), y: p.y - rand(6, 40), vx: rand(-50, 50), vy: rand(-240, -110),
        color: i % 2 ? '#fff2c0' : '#d8f6ff', len: rand(7, 12), wide: 2.4, rot: 1.5,
        life: rand(0.5, 0.85), maxLife: 0.85, delay: rand(0, 0.2)
      });
    }
    for (const m of this.monsters) {
      if (m.state === 'dead') continue;
      if (Math.hypot(m.x - p.x, (m.y - m.h / 2) - cy) <= radius + m.w * 0.3) {
        m.takeDamage(Math.max(1, Math.round(p.atk * 3.8 * rand(0.95, 1.05))), p.x, 'skill', false, this, { knock: 3.2, step: 3, attr: 'holy', inflict });
        this.addEffect({ type: 'holyCross', x: m.x, y: m.y - m.h / 2, life: 0.5, maxLife: 0.5, color: '#fff2c0' });
        hits++;
      }
    }
    const heal = Math.round(p.maxHp * (hits ? 0.28 : 0.15));
    const before = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + heal);
    this.addFloat(p.x, p.y - 86, `+${Math.round(p.hp - before)} HP`, '#7ef29a', 15);
    this.addFloat(p.x, p.y - 112, '천상의 심판!', '#fff2c0', 20);
    this.shake(13);
    this.critFlash = Math.max(this.critFlash, 0.22);
    this.levelFlash = Math.max(this.levelFlash, 0.7);
  },

  castTempest(p, inflict) {
    Sound.play('rain');
    this.addEffect({ type: 'windSpiral', x: p.x + p.facing * 26, y: p.y - 38, life: 0.9, maxLife: 0.9, facing: p.facing });
    for (let i = 0; i < 5; i++) {
      this.addEffect({
        type: 'arrowStreak', x: p.x + p.facing * 22, y: p.y - 44 + rand(-10, 10), facing: p.facing,
        life: 0.5, maxLife: 0.5, delay: i * 0.06, color: '#d8ffe8'
      });
    }
    this.addEffect({ type: 'ring', x: p.x, y: p.y - 40, life: 0.4, maxLife: 0.4 });
    this.addFloat(p.x, p.y - 108, '폭풍의 화살!', '#d8ffe8', 20);
    for (let i = 0; i < 18; i++) {
      const delay = i * 0.055;
      this.shots.push({
        kind: 'arrow', big: i % 4 === 0, x: p.x + p.facing * (20 + 900 * delay), y: p.y - 38 + rand(-14, 14),
        vx: p.facing * 900, vy: rand(-110, 110), dmg: p.atk * 0.95,
        life: 1.2, delay, pierce: i % 4 === 0 ? 1 : 0, hits: new Set(), facing: p.facing, attr: 'arrow', inflict
      });
    }
    this.shake(6);
    /* v45 — 두 번째 바람 소용돌이 + 폭풍 궤적 + 발사구 섬광 (18발의 밀도를 눈으로 보이게) */
    this.addEffect({ type: 'windSpiral', x: p.x + p.facing * 30, y: p.y - 34, life: 0.7, maxLife: 0.7, facing: p.facing, delay: 0.12 });
    this.addEffect({ type: 'windSpiral', x: p.x + p.facing * 40, y: p.y - 30, life: 1.2, maxLife: 1.2, facing: p.facing, delay: 0.3 });
    this.addEffect({ type: 'rayBurst', x: p.x + p.facing * 34, y: p.y - 42, len: 60, rays: 12, color: '#d8ffe8', core: '#ffffff', life: 0.3, maxLife: 0.3 });
    this.addEffect({ type: 'runeRing', x: p.x, y: p.y - 6, r: 46, color: '#bfffe0', life: 0.5, maxLife: 0.5, fadeIn: true });
    for (let i = 0; i < this.fxN(9); i++) {
      this.addEffect({
        type: 'arrowStreak', x: p.x + p.facing * (26 + i * 10), y: p.y - 44 + rand(-16, 16), facing: p.facing,
        life: 0.4, maxLife: 0.4, delay: i * 0.05, color: '#d8ffe8'
      });
    }
  },

  castStarlight(p, map, inflict) {
    Sound.play('meteor');
    this.levelFlash = Math.max(this.levelFlash, 0.6);
    this.addEffect({ type: 'magicCircle', x: p.x, y: p.y - 6, life: 0.9, maxLife: 0.9, r: 64, color: '#e0d0ff' });
    this.addFloat(p.x, p.y - 118, '성좌 강림!', '#e0d0ff', 20);
    for (let i = 0; i < 5; i++) {
      const off = p.facing * (90 + (i % 3) * 105 + rand(-16, 16));
      const tx = clamp(p.x + off, 40, map.width - 40);
      const delay = 0.3 + i * 0.16;
      this.addEffect({ type: 'meteorFall', x: tx - p.facing * 110, y: p.y - 320, vx: p.facing * 110, vy: 640,
        life: 0.5, maxLife: 0.5, targetY: p.y - 20, color: '#c8f0ff', delay
      });
      this.addEffect({ type: 'magicCircle', x: tx, y: p.y - 6, life: 0.9, maxLife: 0.9, r: 84, color: '#e0d0ff', delay, spin: 0.7 });
      this.addEffect({ type: 'runeRing', x: tx, y: p.y - 6, r: 92, color: '#e0e8ff', life: 0.9, maxLife: 0.9, delay, dir: -1 });
      this.spawnZone({ x: tx, y: p.y, r: 92, dmg: p.atk * 2.9, delay, magic: true, owner: 'player', inflict });
    }
    /* v45 — 다섯 별을 잇는 성좌 문양 (화면 좌표 기준으로 캐스터 위 하늘에 그린다) */
    this.addEffect({
      type: 'constellation', x: p.x, y: p.y - 150, points: [[-190, 40], [-70, -10], [20, 26], [130, -22], [230, 18]],
      color: '#bfe4ff', big: true, life: 2.4, maxLife: 2.4, delay: 0.1
    });
    this.addEffect({ type: 'rayBurst', x: p.x, y: p.y - 46, len: 74, rays: 14, color: '#bff2ff', core: '#ffffff', life: 0.45, maxLife: 0.45 });
    /* v45 — 시전 뒤 한동안 남는 별빛 기둥 (궁극기의 여운) */
    this.addEffect({ type: 'pillar', x: p.x, y: p.y, life: 1.8, maxLife: 1.8, color: '#bff2ff', thin: true });
    this.addEffect({ type: 'auraOrb', x: p.x, y: p.y - 46, r: 52, color: '#d8e8ff', life: 1.1, maxLife: 1.1 });
    this.shake(11);
  },

  /* 별빛 탄막 같은 적 투사체 */
  spawnBolt(o) {
    const hz = {
      kind: 'bolt', x: o.x, y: o.y, vx: o.vx, vy: o.vy, r: o.r || 9,
      dmg: o.dmg, life: o.life || 3.4, maxLife: o.life || 3.4,
      hit: false, color: o.color || '#bff2ff', style: o.kind || 'star'
    };
    this.hazards.push(hz);
    /* v45 — 보스의 탄은 발사 순간 어두운 총구와 검은 잔해 꼬리를 남긴다 (일반 몬스터 탄은 그대로) */
    if (o.dark === true) {
      this.addEffect({ type: 'auraOrb', x: o.x, y: o.y, r: (o.r || 9) * 2.6, dark: true, color: hz.color, life: 0.24, maxLife: 0.24 });
      for (let i = 0; i < this.fxN(3); i++) {
        this.addEffect({
          type: 'shard', x: o.x, y: o.y, vx: rand(-90, 90) - hz.vx * 0.12, vy: rand(-70, 50) - hz.vy * 0.12,
          dark: true, color: '#2a0c1e', rim: hz.color, len: rand(4, 8), wide: 2, rot: rand(-4, 4),
          life: rand(0.18, 0.3), maxLife: 0.3
        });
      }
    }
    if (typeof Net !== 'undefined') Net.shareHazard(hz, this);
  }
,
  /* 장판 (예고 후 폭발) — owner: 'boss' | 'player' */
  spawnZone(o) {
    const delay = o.delay || 0.8;
    const hz = {
      kind: 'zone', x: o.x, y: o.y, r: o.r || 60, dmg: o.dmg,
      timer: delay, life: delay + 0.5, maxLife: delay + 0.5,
      hit: false, owner: o.owner || 'boss', color: o.color || (o.magic ? '#c8a8ff' : '#bff2ff'),
      inflict: o.inflict || null
    };
    if (hz.owner !== 'player') hz.pal = o.pal || null;
    this.hazards.push(hz);
    /* v45 — 장판이 떨어지기 전 바닥에 전조 문양을 깔아 둔다 (플레이어=밝은 룬 / 보스=어두운 인장) */
    if (hz.owner === 'player') {
      this.addEffect({ type: 'runeRing', x: hz.x, y: hz.y - 4, r: hz.r * 0.92, color: hz.color, life: delay + 0.12, maxLife: delay + 0.12, fadeIn: true });
    } else {
      const rim = (hz.pal && hz.pal.rim) || hz.color || '#b0496e';
      this.addEffect({ type: 'sigil', x: hz.x, y: hz.y - 4, r: hz.r, owner: 'boss', color: rim, life: delay, maxLife: delay, linger: true, dir: -1 });
      const n = this.fxN(5);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        this.addEffect({
          type: 'shard', x: hz.x + Math.cos(a) * hz.r * 0.8, y: hz.y - 6 + Math.sin(a) * hz.r * 0.24,
          vx: -Math.cos(a) * 40, vy: -Math.sin(a) * 14 - 30, dark: true, color: rim, rim,
          len: rand(5, 8), wide: 2.2, rot: rand(-3, 3), life: Math.min(0.8, delay), maxLife: Math.min(0.8, delay), delay: rand(0, delay * 0.4)
        });
      }
    }
    if (typeof Net !== 'undefined') Net.shareHazard(hz, this);
  },

  updateShots(dt) {
    const map = MAPS[this.player.mapId];
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      if (s.delay > 0) {
        s.delay -= dt;
        if (s.delay > 0) continue;
      }
      s.life -= dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const basicShot = s.attackKind === 'basic';
      if (!(s.hits instanceof Set)) s.hits = new Set();
      for (const m of this.monsters) {
        if (m.state === 'dead' || s.hits.has(m.id)) continue;
        if (rectOverlap({ x: s.x - 10, y: s.y - 20, w: 20, h: 40 },
          { x: m.x - m.w / 2, y: m.y - m.h, w: m.w, h: m.h })) {
          s.hits.add(m.id);
          const step = s.step || (s.big ? 3 : 2);
          const crit = basicShot && Math.random() < (s.critChance || 0);
          const variance = basicShot ? rand(0.9, 1.1) : rand(0.92, 1.08);
          const bigMultiplier = basicShot && s.big ? 1.5 : 1;
          const critMul = crit ? (s.critMult || 1.7) : 1;
          const dmg = Math.max(1, Math.round(s.dmg * variance * bigMultiplier * critMul));
          m.takeDamage(dmg, s.x, basicShot ? 'basic' : 'skill', crit, this,
            { knock: step === 3 ? 2.2 : step === 2 ? 1.25 : 1, step, attr: s.attr || (s.kind === 'bolt' ? 'magic' : 'arrow'), inflict: s.inflict || null });
          if (s.kind === 'bolt') {
            this.addEffect({ type: 'magicburst', x: m.x, y: m.y - m.h / 2, life: 0.42, maxLife: 0.42, big: !!s.big });
            Sound.play('magic');
          } else {
            this.addHitSpark(m.x, m.y - m.h / 2, !!s.big, s.attr || 'arrow');
            Sound.play('arrow');
          }
          if (basicShot) this.hitStopFx(crit ? 45 : s.big ? 40 : 26, crit ? 7 : s.big ? 6 : 2.6, crit);
          if (s.pierce > 0) s.pierce--; else s.life = 0;
          break;
        }
      }
      if (s.life <= 0 || s.x < -40 || s.x > map.width + 40) this.shots.splice(i, 1);
    }
  }
,
  /* ---------------- 5단계: 전직 ---------------- */
  chooseJob(jobId) {
    const p = this.player;
    if (!JOBS[jobId]) return false;
    if (p.level < JOB_LEVEL) {
      UI.toast(`Lv.${JOB_LEVEL}부터 전직할 수 있어요 (현재 Lv.${p.level})`, '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    const first = !p.job;
    const changed = p.job !== jobId;
    const hadSecond = !!p.job2;
    p.setJob(jobId);
    const starterWeapons = { warrior: 'wood_sword', archer: 'archer_hunter_bow', mage: 'mage_apprentice_staff' };
    const starterId = starterWeapons[jobId];
    const receivedStarter = !p.itemCount(starterId);
    if (receivedStarter) p.addItem(starterId, 1);
    if (!p.equip.weapon || !p.canEquip(p.equip.weapon)) p.equip.weapon = starterId;
    if (changed) {
      Sound.play('job');
      this.addEffect({ type: 'levelup', x: p.x, y: p.y, life: 1.4, maxLife: 1.4 });
      this.addSparkle(p.x, p.y - 50, JOBS[jobId].color, 30);
      this.addFloat(p.x, p.y - 100, first ? `${JOBS[jobId].name} 전직!` : `${JOBS[jobId].name}(으)로 변경`, JOBS[jobId].color, 18);
      UI.toast(first
        ? `${JOBS[jobId].name}(으)로 전직했어요! R · T 직업 스킬을 사용해 보세요`
        : `${JOBS[jobId].name}(으)로 직업을 바꿨어요`, '#ffe9a6');
    }
    if (receivedStarter) UI.toast(`${ITEMS[starterId].name}을(를) 받았어요`, '#ffe9a6');
    if (changed && hadSecond) UI.toast('직업이 바뀌어 2차 전직이 해제됐어요 (Lv.15에 다시 전직할 수 있어요)', '#ffd9a0');
    UI.closePanel();
    this.saveGame();
    return true;
  },
  /* ---------------- 3-1단계: 2차 전직 ---------------- */
  chooseJob2(job2Id) {
    const p = this.player;
    const j2 = (typeof JOBS2 !== 'undefined') ? JOBS2[job2Id] : null;
    if (!j2) return false;
    if (!p.job || j2.base !== p.job) {
      UI.toast('1차 전직을 마친 뒤에 2차 전직할 수 있어요 (J)', '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    if (p.level < JOB2_LEVEL) {
      UI.toast(`Lv.${JOB2_LEVEL}부터 2차 전직할 수 있어요 (현재 Lv.${p.level})`, '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    const before = p.maxHp;
    p.setJob2(job2Id);
    Sound.play('job');
    this.addEffect({ type: 'levelup', x: p.x, y: p.y, life: 1.5, maxLife: 1.5 });
    this.addEffect({ type: 'pillar', x: p.x, y: p.y, life: 1.4, maxLife: 1.4, color: j2.color });
    this.addEffect({ type: 'magicCircle', x: p.x, y: p.y - 6, life: 0.9, maxLife: 0.9, r: 62, color: j2.color });
    this.addSparkle(p.x, p.y - 50, j2.color, 34);
    this.levelFlash = 0.9;
    this.addFloat(p.x, p.y - 104, `2차 전직 · ${j2.name}!`, j2.color, 19);
    UI.toast(`${j2.name}(으)로 2차 전직했어요! Y 키로 ${j2.skill.name}을(를) 쓰세요`, '#ffe9a6');
    UI.toast(j2.passiveText, j2.color);
    UI.closePanel();
    this.saveGame();
    return true;
  },
  /* ---------------- 3차: 3차 전직 (Lv.25) ---------------- */
  chooseJob3(job3Id) {
    const p = this.player;
    const j3 = (typeof JOBS3 !== 'undefined') ? JOBS3[job3Id] : null;
    if (!j3) return false;
    if (!p.job2 || j3.base !== p.job2) {
      UI.toast('2차 전직을 마친 뒤에 3차 전직할 수 있어요 (J)', '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    if (p.level < JOB3_LEVEL) {
      UI.toast(`Lv.${JOB3_LEVEL}부터 3차 전직할 수 있어요 (현재 Lv.${p.level})`, '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    p.setJob3(job3Id);
    Sound.play('job');
    this.addEffect({ type: 'levelup', x: p.x, y: p.y, life: 1.7, maxLife: 1.7 });
    this.addEffect({ type: 'pillar', x: p.x, y: p.y, life: 1.7, maxLife: 1.7, color: j3.color });
    this.addEffect({ type: 'magicCircle', x: p.x, y: p.y - 6, life: 1.0, maxLife: 1.0, r: 78, color: j3.color });
    this.addEffect({ type: 'holyCross', x: p.x, y: p.y - 44, life: 0.9, maxLife: 0.9, color: j3.color, big: true });
    this.addSparkle(p.x, p.y - 50, j3.color, 40);
    this.levelFlash = 1.0;
    this.shake(5);
    this.addFloat(p.x, p.y - 108, `3차 전직 · ${j3.name}!`, j3.color, 20);
    UI.toast(`${j3.name}(으)로 3차 전직했어요! U 키로 ${j3.ultimate.name}을(를) 쓰세요`, '#ffe9a6');
    UI.toast(j3.passiveText, j3.color);
    UI.closePanel();
    this.saveGame();
    return true;
  }
,
  /* ---------------- 5단계: 장비 강화 ---------------- */
  enhance(id) {
    const p = this.player;
    if (!ITEMS[id] || p.itemCount(id) <= 0) {
      UI.toast('갖고 있지 않은 장비예요', '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    const lv = p.enhLevel(id);
    if (lv >= ENH_MAX) {
      UI.toast(`이미 +${ENH_MAX} 최고 강화예요`, '#ffd84a');
      Sound.play('deny');
      return false;
    }
    const cost = ENHANCE.steps[lv];
    if (p.meso < cost.meso) {
      UI.toast(`메소가 부족해요 (${fmt(cost.meso)} 필요)`, '#ffb3b3');
      Sound.play('deny');
      return false;
    }
    for (const k of Object.keys(cost.mats)) {
      if (p.matCount(k) < cost.mats[k]) {
        UI.toast(`${MATERIALS[k].name}이(가) 부족해요 (${cost.mats[k]} 필요)`, '#ffb3b3');
        Sound.play('deny');
        return false;
      }
    }
    p.meso -= cost.meso;
    for (const k of Object.keys(cost.mats)) {
      p.mats[k] -= cost.mats[k];
      if (p.mats[k] <= 0) delete p.mats[k];
    }
    const hasBoost = p.enhBoost > 0;
    const successRate = Math.min(0.98, cost.rate + (hasBoost ? 0.08 : 0));
    if (hasBoost) p.enhBoost--;
    const success = Math.random() < successRate;
    if (success) {
      p.enh[id] = lv + 1;
      Sound.play('enhance');
      /* 3순위 — 빛기둥 · 파티클 · 섬광 연출 */
      this.addEffect({ type: 'pillar', x: p.x, y: p.y, life: 1.25, maxLife: 1.25, color: '#ffe06a' });
      this.addEffect({ type: 'impact', x: p.x, y: p.y - 46, life: 0.55, maxLife: 0.55, color: '#fff2b0' });
      this.addFloat(p.x, p.y - 94, `+${lv + 1} 강화 성공!`, '#ffe06a', 19);
      this.addSparkle(p.x, p.y - 52, '#ffe9a6', 26);
      this.addSparkle(p.x, p.y - 52, '#ffffff', 12);
      this.addSparkle(p.x, p.y - 120, '#fff6c8', 18);
      this.shake(5);
      this.levelFlash = Math.max(this.levelFlash, 0.5);
      UI.enhanceFx(true, `+${lv + 1} 강화 성공!`, ITEMS[id].name);
      UI.toast(`${ITEMS[id].name} +${lv + 1} 강화 성공! (확률 ${Math.round(successRate * 100)}%)`, '#ffd84a');
      if (lv + 1 === ENH_MAX) UI.toast('최고 강화 달성! 무기에서 은은한 광채가 흘러요', '#ffe06a');
    } else {
      p.meso += Math.floor(cost.meso / 2);
      Sound.play('enhfail');
      /* 3순위 — 실패는 부드러운 안심 물결 */
      this.addEffect({ type: 'soothe', x: p.x, y: p.y, life: 1.1, maxLife: 1.1 });
      this.addSparkle(p.x, p.y - 48, '#b9f2d0', 10);
      this.addFloat(p.x, p.y - 94, '강화 실패 · 장비 무사', '#b9f2d0', 15);
      UI.enhanceFx(false, '장비는 무사해요', ITEMS[id].name);
      UI.toast('강화 실패 — 장비는 파괴되지 않고 등급도 내려가지 않아요 (메소 절반 환급)', '#ffb3b3');
    }
    this.player.hp = Math.min(this.player.hp, this.player.maxHp);
    UI.refresh();
    this.saveGame();
    return success;
  }
,
  /* ---------------- 5단계: 수집 도감 기록 ---------------- */
  recordCodex(cat, id) {
    const p = this.player;
    if (!p || !DEX[cat] || !DEX[cat].entries[id]) return false;
    if (!p.codex[cat]) p.codex[cat] = {};
    const isNew = !p.codex[cat][id];
    p.codex[cat][id] = (p.codex[cat][id] || 0) + 1;
    if (isNew) {
      const meta = DEX[cat].entries[id];
      UI.toast(`도감 등록 · ${meta.name}  (B 키로 확인)`, DEX[cat].color || '#ffe9a6');
      Sound.play('dexnew');
      this.addSparkle(p.x, p.y - 62, DEX[cat].color || '#ffe9a6', 12);
      for (const r of DEX_REWARDS) {
        if (p.dexCount(r.cat) === r.need) {
          UI.toast(`도감 달성 — ${r.name} · ${r.desc}`, '#ffd84a');
          Sound.play('piece');
        }
      }
      this.saveGame();
    }
    return isNew;
  }
,
  /** 재료 획득을 도감에 기록 (물고기는 낚시 카테고리) */
  recordMaterialDex(id) {
    const fishIds = ['carp', 'rainbow_trout', 'golden_carp', 'pearl'];
    this.recordCodex(fishIds.includes(id) ? 'fish' : 'loot', id);
  }
,
  /* ---------------- 4단계: 기타 선율 스킬 (E) ---------------- */
  playMelody() {
    const p = this.player;
    if (p.dead) return false;
    /* 3단계 — 제11장 3페이즈: E는 마지막 소절의 한 마디가 된다 */
    if (this.raid && this.raid.phase === 3) return this.ensemblePress();
    /* 1·2페이즈 — 성소의 선율은 아직 봉인되어 있다 */
    if (typeof Story !== 'undefined' && Story.melodySealed()) {
      UI.toast('이곳에서는 선율이 멈춰 있어요 — 빈 박 위에서 초침을 흘려보내세요', '#8fd8ff');
      Sound.play('deny');
      return false;
    }
    /* 검수 반영 — HP 임계값에서 멈춘 보스는 마지막 타격이 아니라 연주로 마무리한다 */
    const calm = this.calmTarget();
    if (calm) return this.calmBoss(calm);
    /* 3차 레이드 — 크로노스가 시간을 멈춘 동안 E 공명 */
    const reson = this.resonateTarget();
    if (reson) return this.resonateBoss(reson);
    if (this.melodyCd > 0) {
      UI.toast(`아직 연주할 수 없어요 · ${this.melodyCd.toFixed(1)}초`, '#8fc4ff');
      Sound.play('deny');
      return false;
    }
    const glv = (p.story && p.story.guitar) || 1;
    const lv = glv >= 3 ? 3 : glv >= 2 ? 2 : 1;
    const cost = lv >= 3 ? 14 : lv >= 2 ? 16 : 20;
    if (p.mp < cost) {
      UI.toast('MP가 부족해요', '#8fc4ff');
      Sound.play('deny');
      return false;
    }
    p.mp -= cost;
    this.melodyCd = lv >= 3 ? 6.0 : lv >= 2 ? 7.5 : 9.5;
    this.melodyCdMax = this.melodyCd;
    p.guitarTimer = 1.0;
    Sound.play(lv >= 3 ? 'guitar3' : lv >= 2 ? 'guitar2' : 'guitar');

    const radius = lv >= 3 ? 286 : lv >= 2 ? 240 : 186;
    const cy = p.y - 36;
    const melodyColor = lv >= 3 ? '#ffb45a' : lv >= 2 ? '#ffe06a' : '#ffd9a0';
    this.addEffect({ type: 'melody', x: p.x, y: cy, life: 0.9, maxLife: 0.9, radius, color: melodyColor });
    /* 떠오르는 음표 — 세 번째마다 겹음표(♫)로 리듬을 만든다 */
    const noteCols = ['#ffe06a', '#ffb45a', '#8fd8ff', '#c8a8ff'];
    for (let i = 0; i < (lv >= 3 ? 18 : lv >= 2 ? 14 : 9); i++) {
      this.addEffect({
        type: 'note', x: p.x + rand(-24, 24), y: p.y - 40 - rand(0, 14),
        life: rand(0.8, 1.3), maxLife: 1.3,
        vx: rand(-70, 70), vy: rand(-95, -40),
        color: noteCols[i % noteCols.length], note: i, double: i % 3 === 1
      });
    }
    let hitAny = false;
    for (const m of this.monsters) {
      if (m.state === 'dead') continue;
      const d = Math.hypot(m.x - p.x, (m.y - m.h / 2) - cy);
      if (d <= radius) {
        const dmg = Math.max(1, Math.round(p.atk * (lv >= 3 ? 2.0 : lv >= 2 ? 1.75 : 1.25) * rand(0.9, 1.1)));
        m.takeDamage(dmg, p.x, 'skill', false, this, { knock: lv >= 2 ? 2.6 : 1.9, step: 2, attr: 'melody' });
        if (!m.isBoss) m.hurtTimer = Math.max(m.hurtTimer, 0.5);
        /* 공격 연출 분리 — 맞은 적 위치의 금빛 음파 링 + 음표 섬광 */
        this.addEffect({ type: 'shockRing', x: m.x, y: m.y - m.h / 2, life: 0.4, maxLife: 0.4, r: 20, color: '#ffe06a', thin: true });
        this.addEffect({ type: 'note', x: m.x + rand(-8, 8), y: m.y - m.h * 0.7, life: 0.7, maxLife: 0.7, vx: rand(-40, 40), vy: -70, color: '#ffe06a', note: 2, double: false });
        hitAny = true;
      }
    }
    const heal = Math.round(p.maxHp * (lv >= 3 ? 0.20 : lv >= 2 ? 0.16 : 0.10) * (1 + (p.bondHeal || 0)));
    const before = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + heal);
    /* 회복 연출 분리 — 발밑에서 올라오는 연둣빛 치유 파동 + 회복 십자 */
    this.addEffect({ type: 'healWave', x: p.x, y: p.y - 6, life: 0.95, maxLife: 0.95, color: '#a8ffc8' });
    this.addFloat(p.x, p.y - 100, `+${Math.round(p.hp - before)} HP`, '#7ef29a', 14);
    if (hitAny) this.shake(4);
    this.addSparkle(p.x, p.y - 40, '#ffe9a6', 12);
    UI.toast(lv >= 3 ? '남은 악보의 선율 — 마을이 함께 울려요' : lv >= 2 ? '기타 선율 · 어쿠스틱 코드 — 정령들이 잠잠해져요' : '기타 선율 — 정령들이 잠잠해져요', '#ffe9a6');
    this.saveGame();
    return true;
  },

  /* ---------------- 3장 · 외전: 보스 진정/계승 (E) ---------------- */
  /** 현재 맵에서 연주를 기다리는 보스 */
  calmTarget() {
    for (const m of this.monsters) {
      if (m.isBoss && m.calmReady && !m.calmed && m.state === 'calm') return m;
    }
    return null;
  },

  /** 연주 공명을 기다리는 레이드 보스 */
  resonateTarget() {
    for (const m of this.monsters) {
      if (m.isBoss && m.state === 'resonate' && typeof m.resonateByMelody === 'function') return m;
    }
    return null;
  },

  /** E 선율 공명 — 크로노스의 멈춘 시간에 답한다 */
  resonateBoss(m) {
    const p = this.player;
    if (!m || m.state !== 'resonate') return false;
    p.guitarTimer = 1.3;
    this.melodyCd = Math.min(this.melodyCd, 1.2);
    this.melodyCdMax = Math.max(this.melodyCdMax, 9.5);
    const ok = m.resonateByMelody(this);
    if (ok) {
      /* 3-2단계 — 남의 맵 보스라면 맵을 맡은 사람에게 공명을 알린다 */
      if (typeof Net !== 'undefined' && m.netRemote) Net.shareResonate(m);
      UI.toast('선율이 시간에 닿았어요 — 크로노스가 잠시 멈췄어요', '#ffe6a0');
      this.saveGame();
    }
    return ok;
  },

  /** 기타 선율로 보스를 진정(킹슬라임) / 계승(아르카)으로 마무리 */
  calmBoss(m) {
    if (!m || !m.calmReady || m.calmed) return false;
    if (this.bossPeace) this.bossPeace[m.type === 'boss2' ? 'star_boss' : m.type === 'boss3' ? 'shipwreck' : m.type === 'boss4' ? 'sanctum' : m.type === 'boss_water' ? 'root_boss' : m.type === 'boss_whale' ? 'tide_reef' : m.type === 'boss_mail' ? 'mail_storm' : 'boss'] = true;
    const meta = (typeof Story !== 'undefined') ? Story.bossCalm(m.type) : null;
    m.calmed = true;
    m.calmTimer = 0.9;
    /* 3-2단계 — 친구 맵의 보스라면 그 맵을 맡은 사람에게 연주를 알린다 */
    if (typeof Net !== 'undefined' && m.netRemote) Net.shareCalm(m);
    const p = this.player;
    p.guitarTimer = 1.4;
    if (typeof Sound !== 'undefined') Sound.play('guitar2');
    /* 화면이 잠깐 느려지고 음표가 보스를 잠재운다 — bossdie · 큰 흔들림은 쓰지 않는다 */
    this.hitStopFx(70, 2.4, false);
    const cy = m.y - m.h / 2;
    this.addEffect({ type: 'melody', x: m.x, y: cy, life: 1.4, maxLife: 1.4, radius: 120, color: meta ? meta.color : '#ffe06a' });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      this.addEffect({
        type: 'note', x: m.x + Math.cos(a) * 46, y: cy + Math.sin(a) * 30,
        life: rand(1.0, 1.7), maxLife: 1.7,
        vx: Math.cos(a) * 14, vy: -30 - rand(0, 24),
        color: pick(['#ffe06a', '#ffd9a0', '#c8a8ff', '#8fd8ff']), note: i
      });
    }
    this.addSparkle(m.x, cy, meta ? meta.color : '#ffe06a', 24);
    this.saveGame();
    return true;
  },

  /* ---------------- 4장: 마을의 합주 연출 ---------------- */
  /** 4-3 큐시트 — 주민 실루엣 · 박수 · 네 번째 조각 · 2초 정적 */
  startFinale() {
    this.finaleT = 9;
    this.finaleAcc = 0;
    this.finaleStage = 0;
    this.finaleMarks = {};
    this.finaleSilence = 0;
    const cf = MAPS.town.campfire || { x: this.player.x, y: MAPS.town.groundY };
    this.silhouettes = [
      { x: cf.x - 130, y: MAPS.town.groundY, s: 0.86, at: 0.9, k: 0, clap: 0 },
      { x: cf.x + 96, y: MAPS.town.groundY, s: 1.02, at: 1.4, k: 0, clap: 0 },
      { x: cf.x + 186, y: MAPS.town.groundY, s: 0.8, at: 1.9, k: 0, clap: 0 }
    ];
    this.storyBanner = {
      t: 2.2, max: 2.2,
      title: '마을의 합주',
      lines: ['모닥불 앞에 마을 사람들이 모였어요.']
    };
    if (typeof Sound !== 'undefined') Sound.play('ending');
  },

  updateFinale(dt) {
    /* 마을을 떠나면 합주 연출을 접고 완료 배너만 남긴다 */
    if (this.player.mapId !== 'town' && (this.finaleT > 0 || this.finaleSilence > 0)) {
      this.finaleT = 0;
      this.finaleSilence = 0;
      this.silhouettes = [];
      if (this.storyBannerPending) { this.storyBanner = this.storyBannerPending; this.storyBannerPending = null; }
      return;
    }
    /* 9초 뒤 2초 정적 — 모닥불 타는 소리만 남긴다 */
    if (this.finaleSilence > 0) {
      this.finaleSilence = Math.max(0, this.finaleSilence - dt);
      this.finaleAcc += dt;
      for (const s of this.silhouettes) s.clap = Math.max(0, s.clap - dt);
      if (this.finaleSilence === 0) {
        if (this.storyBannerPending) { this.storyBanner = this.storyBannerPending; this.storyBannerPending = null; }
        UI.toast('단풍마을의 멜로디가 완성됐어요', '#ffe9a6');
      }
      return;
    }
    if (this.finaleT <= 0) {
      for (const s of this.silhouettes) s.clap = Math.max(0, s.clap - dt);
      return;
    }
    const total = 9;
    this.finaleT = Math.max(0, this.finaleT - dt);
    const el = total - this.finaleT;
    const cf = MAPS.town.campfire || { x: this.player.x, y: MAPS.town.groundY };
    const p = this.player;
    this.finaleMarks = this.finaleMarks || {};
    const at = (t, fn) => {
      const key = 'm' + Math.round(t * 10);
      if (el >= t && !this.finaleMarks[key]) { this.finaleMarks[key] = true; fn(); }
    };

    /* 주민 실루엣이 문간·창가에서 하나둘 나타난다 */
    for (const s of this.silhouettes) {
      if (el >= s.at && s.k < 1) {
        s.k = Math.min(1, s.k + dt / 0.6);
        if (s.k === 1) this.addSparkle(s.x, s.y - 40, '#ffd9a0', 6);
      }
    }

    at(0.5, () => {
      /* 덕팔 장구 — 둥— 둥— */
      if (typeof Sound !== 'undefined') Sound.play('janggu');
      const dx = cf.x + 40;
      for (let i = 0; i < 3; i++) {
        const meta = MELODY_PIECES[['ember', 'water', 'lullaby'][i]];
        this.addEffect({
          type: 'note', x: dx + rand(-30, 30), y: cf.y - 60 - rand(0, 20),
          life: 1.8, maxLife: 1.8, vx: rand(-10, 10), vy: -16, color: meta.color, note: i
        });
      }
    });
    at(1.5, () => {
      const mari = MAPS.town.npcs.find(n => n.id === 'healer');
      const fx = mari ? Math.max(mari.x, this.camera.x + 110) : cf.x - 140;
      this.addFloat(fx, (mari ? mari.y : cf.y) - 104, '라— 라라—', '#ffe9b8', 15);
    });
    at(2.2, () => {
      if (this.pet) this.addFloat(this.pet.x, this.pet.y - 62, '멍—', '#ffd9a0', 14);
    });
    at(3.0, () => {
      const mari = MAPS.town.npcs.find(n => n.id === 'healer');
      const fx = mari ? Math.max(mari.x, this.camera.x + 120) : cf.x - 140;
      this.addFloat(fx, (mari ? mari.y : cf.y) - 126, '조금 엇나가도 좋네요.', '#ffe9b8', 13);
    });
    at(3.8, () => {
      /* 주민 손뼉 — 하나, 둘, 셋 (Web Audio 합성) */
      if (typeof Sound !== 'undefined') Sound.play('applause');
      for (const s of this.silhouettes) {
        if (s.k > 0) {
          s.clap = 3.2;
          this.addEffect({ type: 'applause', x: s.x, y: s.y - 46, life: 1.4, maxLife: 1.4, color: '#ffe9b8' });
        }
      }
    });
    at(5.0, () => {
      /* 네 번째 조각은 모닥불이 아니라 사람들 사이에서 떠오른다 */
      const mid = this.silhouettes.length
        ? (this.silhouettes.reduce((a, s) => a + s.x, 0) / this.silhouettes.length)
        : cf.x;
      this.addEffect({ type: 'pillar', x: mid, y: MAPS.town.groundY, life: 1.6, maxLife: 1.6, color: '#ffe06a' });
      this.addFloat(mid, MAPS.town.groundY - 150, '네 번째 조각 · 합주', '#ffe06a', 16);
      for (let i = 0; i < 10; i++) {
        this.addEffect({
          type: 'note', x: mid + rand(-70, 70), y: MAPS.town.groundY - rand(30, 70),
          life: rand(1.2, 2.0), maxLife: 2.0,
          vx: rand(-16, 16), vy: -22 - rand(0, 18),
          color: i % 3 === 0 ? '#ffe06a' : pick(['#ffb45a', '#8fd8ff', '#c8a8ff']), note: i
        });
      }
    });
    at(6.5, () => {
      this.addFloat(p.x, p.y - 116, '이제 다 들려요.', '#fff2c8', 15);
    });
    at(8.0, () => {
      /* 음표가 천천히 밤하늘로, 불꽃이 크게 솟는다 — 큰 흔들림 없이 */
      this.shake(3);
      for (let i = 0; i < 12; i++) {
        this.addEffect({
          type: 'note', x: cf.x + rand(-50, 50), y: cf.y - rand(20, 60),
          life: rand(1.6, 2.4), maxLife: 2.4,
          vx: rand(-10, 10), vy: -30 - rand(0, 16),
          color: pick(['#ffb45a', '#8fd8ff', '#c8a8ff', '#ffe06a']), note: i
        });
      }
      this.addSparkle(cf.x, cf.y - 34, '#ffe9a6', 18);
    });

    if (this.finaleT === 0) this.finaleSilence = 2.0;
  },

  /* ---------------- v40 — 연속 콤보 ---------------- */
  /** 몬스터를 때릴 때마다 호출 — 카운터가 쌓이고 10/25/50에서 강조 */
  registerCombo(n, m) {
    const p = this.player;
    if (!p || p.dead) return;
    const res = p.addCombo(n || 1);
    if (res.crossed) {
      const t = COMBO_TIERS[res.tier - 1];
      this.comboFlashT = 0.7;
      this.comboFlashN = p.comboCount;
      this.addFloat(p.x, p.y - 120, `${p.comboCount} COMBO!`, res.tier >= 3 ? '#ffd84a' : res.tier === 2 ? '#ffe9a6' : '#cfeaff', 18);
      this.addEffect({ type: 'shockRing', x: p.x, y: p.y - 34, life: 0.42, maxLife: 0.42, r: 54, color: t.drop ? '#ffd84a' : '#bff2ff' });
      Sound.play('combo');
      this.shake(2.5);
    }
  },
  /** 콤보 피해 배율 (1 / 1.05 / 1.10 / 1.15) */
  comboDamageMul() {
    const p = this.player;
    return 1 + (p ? p.comboDmgBonus : 0);
  },
  /** 콤보 드롭 확률 보너스 (0 / 0 / 0.1 / 0.2) */
  comboDropBonus() {
    const p = this.player;
    return p ? p.comboDropBonus : 0;
  },

  onMonsterKilled(m) {
    const p = this.player;
    if (typeof Story !== 'undefined') Story.onKill(m.type);
    this.recordCodex('monsters', m.type);
    if (typeof QuestSystem !== 'undefined') QuestSystem.event('kill', m.type, 1);
    const expMult = 1 + p.buffExp + p.trophyBonus.exp;
    /* v40 — 엘리트는 경험치·메소 3배 */
    const eliteExpK = m.elite ? MONSTER_ELITE.exp : 1;
    const expGain = Math.round(m.cfg.exp * eliteExpK);
    p.gainExp(expGain, this);
    /* 3번 — 사냥 틱이 텃밭 성장을 돕는다 */
    Home.tickKills(p, m.elite ? 3 : 1);
    /* v40 — 콤보 단계가 드롭 확률을 올린다 */
    const dropMult = 1 + p.buffDrop + this.comboDropBonus();
    // 메소 드롭
    const eliteMesoK = m.elite ? MONSTER_ELITE.meso : 1;
    const amount = randInt(m.cfg.meso[0], m.cfg.meso[1]) * eliteMesoK;
    const n = amount > m.cfg.meso[1] * eliteMesoK * 0.8 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      this.drops.push(new Drop('meso', m.x + rand(-10, 10), m.y - 18, Math.max(2, Math.round(amount / n))));
    }
    if (Math.random() < Math.min(1, m.cfg.potion * dropMult)) {
      this.drops.push(new Drop(Math.random() < 0.6 ? 'hp' : 'mp', m.x + rand(-14, 14), m.y - 20));
    }
    // 장비 드롭
    const itemId = rollEquip(m.type, dropMult);
    if (itemId) this.drops.push(new Drop('equip', m.x + rand(-8, 8), m.y - 26, 0, itemId));
    // 3단계: 전리품 재료 (자동 줍기)
    for (const l of rollLoot(m.type, dropMult)) {
      this.drops.push(new Drop('mat', m.x + rand(-16, 16), m.y - 24, l.n, l.id));
    }
    /* 3단계 — 덕팔 3단계: 재료를 한 번 더 뒤진다 (15%) */
    if (p.bondExtraMat > 0 && Math.random() < p.bondExtraMat) {
      const extra = rollLoot(m.type, dropMult);
      for (const l of extra) {
        this.drops.push(new Drop('mat', m.x + rand(-20, 20), m.y - 28, l.n, l.id));
      }
      this.addFloat(m.x, m.y - m.h - 50, '장부의 마지막 장 — 재료 한 번 더!', '#ffcf8a', 12);
    }
    /* v40 — 엘리트 추가 드롭: 재료 2~3개 + 별빛 조각 */
    if (m.elite) {
      const table = MONSTER_LOOT[m.type] || [];
      if (table.length) {
        this.drops.push(new Drop('mat', m.x + rand(-20, 20), m.y - 26, randInt(2, 3), table[0][0]));
      }
      this.drops.push(new Drop('mat', m.x + rand(-20, 20), m.y - 30, 1, 'star_shard'));
      this.addFloat(m.x, m.y - m.h - 58, '엘리트 보상 ×3 · 재료 추가!', '#ffd84a', 15);
      Sound.play('combo');
    }
    this.addFloat(m.x, m.y - m.h - 34, `EXP +${Math.round(expGain * expMult)}`, '#a8f0b8', 12);
    /* 장신구 특수 옵션 — 처치 시 HP/MP 회복 */
    const rec = p.killRecover();
    if (rec.hp && p.hp < p.maxHp) {
      const before = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + rec.hp);
      if (p.hp - before >= 1) this.addFloat(p.x, p.y - 108, `+${Math.round(p.hp - before)} HP`, '#7ef29a', 12);
    }
    if (rec.mp && p.mp < p.maxMp) {
      const before = p.mp;
      p.mp = Math.min(p.maxMp, p.mp + rec.mp);
      if (p.mp - before >= 1) this.addFloat(p.x, p.y - 92, `+${Math.round(p.mp - before)} MP`, '#8fc4ff', 12);
    }
    this.addBurst(m.x, m.y - m.h / 2);
    if (!m.minion && !this.netGhost(m)) this.respawns.push({ type: m.type, x: m.homeX, y: m.y, at: this.time + 6, sid: m.sid || null });
    // 시체 정리
    m.removeAt = this.time + 0.5;
    setTimeout(() => {
      const i = this.monsters.indexOf(m);
      if (i >= 0 && (m.state === 'dead')) this.monsters.splice(i, 1);
    }, 600);
  },

  /* ---------------- 보스 처치 ---------------- */
  onBossKilled(m) {
    if (m.type === 'boss_water' || m.type === 'boss_whale' || m.type === 'boss_mail') { this.onHubBossKilled(m); return; }
    if (m.type === 'boss2') { this.onBoss2Killed(m); return; }
    if (m.type === 'boss3') { this.onBoss3Killed(m); return; }
    if (m.type === 'boss4') { this.onBoss4Killed(m); return; }
    if (this.bossPeace) this.bossPeace.boss = true;
    this.recordCodex('bosses', 'boss');
    const storyBoss = (typeof Story !== 'undefined' && this.player.story && this.player.story.ch === 3 && !this.player.story.ending);
    /* 검수 반영 — 연주로 잠재운 경우 bossdie 폭발·큰 흔들림 없이 조용히 */
    const calm = !!m.calmed;
    const meta = (typeof Story !== 'undefined') ? Story.bossCalm('boss') : null;
    this.bossDefeat = calm ? 3.0 : 3.2;
    this.levelFlash = calm ? 0.8 : 1.4;
    if (calm) {
      this.shake(3);
      Sound.play('guitar2');
    } else {
      this.shake(16);
      Sound.play('bossdie');
    }
    UI.toast(calm ? meta.toast
      : (storyBoss ? '킹슬라임을 진정시켰어요! 수호 단풍나무가 빛나요' : '킹슬라임 처치! 버섯 숲에 평화가 찾아왔어요'),
    calm ? meta.color : '#ffe06a');
    this.addFloat(m.x, m.y - m.h - 40, calm ? meta.float : (storyBoss ? '잠들었어요…' : 'KING SLIME DOWN!'), calm ? meta.color : '#ffe06a', calm ? 20 : 22);
    if (typeof Story !== 'undefined') {
      Story.onBossCalmed();
      if (storyBoss) this.drops.push(new Drop('piece', m.x, m.y - 30, 0, 'lullaby'));
    }
    if (calm) {
      /* 잠든 왕 — 음표가 천천히 감싸고 빛가루만 남는다 */
      for (let i = 0; i < 18; i++) {
        this.addEffect({
          type: 'note', x: m.x + rand(-50, 50), y: m.y - rand(20, 90),
          life: rand(1.4, 2.4), maxLife: 2.4,
          vx: rand(-12, 12), vy: -26 - rand(0, 20),
          color: pick(['#ffe06a', '#c8a8ff', '#8fd8ff']), note: i
        });
      }
      this.addSparkle(m.x, m.y - m.h / 2, '#ffe06a', 22);
    } else {
      // 폭발 연출
      for (let i = 0; i < 5; i++) {
        this.addEffect({
          type: 'levelup', x: m.x + rand(-40, 40), y: m.y + rand(-30, 10),
          life: 1.2 + i * 0.1, maxLife: 1.2 + i * 0.1
        });
      }
      this.addSparkle(m.x, m.y - m.h / 2, '#ffe06a', 46);
      this.addSparkle(m.x, m.y - m.h / 2, '#ff9a5a', 30);
      for (let i = 0; i < 4; i++) this.addBurst(m.x + rand(-50, 50), m.y - rand(0, 50));
    }

    // 대량 메소
    for (let i = 0; i < 26; i++) {
      this.drops.push(new Drop('meso', m.x + rand(-40, 40), m.y - 20 - rand(0, 30), randInt(45, 90)));
    }
    // 확정 레어 장비 + 추가 확률
    this.drops.push(new Drop('equip', m.x - 26, m.y - 40, 0, 'king_crown'));
    if (Math.random() < 0.5) this.drops.push(new Drop('equip', m.x + 26, m.y - 40, 0, 'flame_sword'));
    // 3-1단계: 장신구 — 수호자의 망토 확정
    this.drops.push(new Drop('equip', m.x + 4, m.y - 54, 0, 'cape_guardian'));
    // 전리품 재료 (진주 등)
    for (const l of rollLoot('boss')) {
      this.drops.push(new Drop('mat', m.x + rand(-30, 30), m.y - 30, l.n, l.id));
    }

    const p = this.player;
    p.gainExp(m.cfg.exp, this);
    m.removeAt = this.time + 2.2;
    setTimeout(() => {
      const i = this.monsters.indexOf(m);
      if (i >= 0 && m.state === 'dead') this.monsters.splice(i, 1);
    }, 2400);
  },

  /* ---------------- 2단계 — 거점 수호 보스 (골잠이·등불등·호롱) ---------------- */
  onHubBossKilled(m) {
    const calm = !!m.calmed;
    const meta = (typeof Story !== 'undefined') ? Story.bossCalm(m.type) : null;
    const mapKey = m.type === 'boss_water' ? 'root_boss' : m.type === 'boss_whale' ? 'tide_reef' : 'mail_storm';
    if (this.bossPeace) this.bossPeace[mapKey] = true;
    this.recordCodex('bosses', m.type);
    if (typeof QuestSystem !== 'undefined') QuestSystem.event('boss', m.type, 1);
    this.bossDefeat = calm ? 3.0 : 3.2;
    this.levelFlash = calm ? 0.8 : 1.4;
    if (calm) { this.shake(3); Sound.play('guitar2'); }
    else { this.shake(14); Sound.play('bossdie'); }
    UI.toast(calm ? (meta ? meta.toast : `${m.name}이 조용해져요`) : `${m.name} 처치!`, calm ? (meta ? meta.color : '#ffe06a') : '#ffe06a');
    this.addFloat(m.x, m.y - m.h - 40, calm ? (meta ? meta.float : '진정') : 'DOWN!', calm ? (meta ? meta.color : '#ffe06a') : '#ffe06a', calm ? 20 : 22);
    if (calm) {
      for (let i = 0; i < 16; i++) {
        this.addEffect({
          type: 'note', x: m.x + rand(-50, 50), y: m.y - rand(20, 90),
          life: rand(1.4, 2.4), maxLife: 2.4,
          vx: rand(-12, 12), vy: -26 - rand(0, 20),
          color: pick(['#ffe06a', '#c8a8ff', '#8fd8ff']), note: i
        });
      }
      this.addSparkle(m.x, m.y - m.h / 2, meta ? meta.color : '#ffe06a', 24);
    } else {
      for (let i = 0; i < 5; i++) {
        this.addEffect({ type: 'levelup', x: m.x + rand(-40, 40), y: m.y + rand(-30, 10), life: 1.2 + i * 0.1, maxLife: 1.2 + i * 0.1 });
      }
      this.addSparkle(m.x, m.y - m.h / 2, '#ffe06a', 42);
    }
    /* 인연 선물 — 첫 정화 보상 */
    if (calm) {
      const gift = m.type === 'boss_whale' ? 'tag_return' : m.type === 'boss_mail' ? 'ring_return' : null;
      if (gift) this.drops.push(new Drop('equip', m.x + 8, m.y - 50, 0, gift));
    }
    for (let i = 0; i < 20; i++) {
      this.drops.push(new Drop('meso', m.x + rand(-40, 40), m.y - 20 - rand(0, 30), randInt(50, 100)));
    }
    for (const l of rollLoot(m.type)) this.drops.push(new Drop('mat', m.x + rand(-30, 30), m.y - 30, l.n, l.id));
    const p = this.player;
    p.gainExp(m.cfg.exp, this);
    if (typeof Story !== 'undefined') Story.onBossCalmed(m.type);
    m.removeAt = this.time + 2.4;
    setTimeout(() => {
      const i = this.monsters.indexOf(m);
      if (i >= 0 && m.state === 'dead') this.monsters.splice(i, 1);
    }, 2600);
  },

  /* ---------------- 2차 보스: 별빛 수호자 아르카 ---------------- */
  onBoss2Killed(m) {
    /* 검수 반영 — 아르카는 쓰러지는 대신 무기를 거두고 길을 연다(계승) */
    if (this.bossPeace) this.bossPeace.star_boss = true;
    const calm = !!m.calmed;
    const meta = (typeof Story !== 'undefined') ? Story.bossCalm('boss2') : null;
    this.bossDefeat = calm ? 3.2 : 3.4;
    this.levelFlash = calm ? 0.9 : 1.6;
    if (calm) {
      this.shake(3);
      Sound.play('guitar2');
    } else {
      this.shake(18);
      Sound.play('boss2die');
    }
    this.recordCodex('bosses', 'boss2');
    if (typeof QuestSystem !== 'undefined') QuestSystem.event('boss', 'boss2', 1);
    UI.toast(calm ? meta.toast : '별빛 수호자 아르카를 쓰러뜨렸어요! 별의 제단이 조용해져요', calm ? meta.color : '#cfe4ff');
    this.addFloat(m.x, m.y - m.h - 40, calm ? meta.float : 'STAR GUARDIAN DOWN!', calm ? meta.color : '#cfe4ff', calm ? 20 : 21);
    if (calm) {
      /* 제단의 길이 열린다 — 빛기둥과 별가루, 음표 */
      this.addEffect({ type: 'pillar', x: m.x, y: m.y, life: 2.2, maxLife: 2.2, color: '#cfe4ff' });
      for (let i = 0; i < 16; i++) {
        this.addEffect({
          type: 'note', x: m.x + rand(-60, 60), y: m.y - rand(30, 110),
          life: rand(1.4, 2.4), maxLife: 2.4,
          vx: rand(-12, 12), vy: -24 - rand(0, 18),
          color: i % 2 ? '#cfe4ff' : '#c8a8ff', note: i
        });
      }
      this.addSparkle(m.x, m.y - m.h / 2, '#cfe4ff', 26);
    } else {
      for (let i = 0; i < 6; i++) {
        this.addEffect({
          type: 'levelup', x: m.x + rand(-50, 50), y: m.y + rand(-40, 10),
          life: 1.3 + i * 0.12, maxLife: 1.3 + i * 0.12
        });
      }
      this.addSparkle(m.x, m.y - m.h / 2, '#cfe4ff', 50);
      this.addSparkle(m.x, m.y - m.h / 2, '#c8a8ff', 34);
      for (let i = 0; i < 6; i++) this.addBurst(m.x + rand(-60, 60), m.y - rand(0, 70));
    }

    for (let i = 0; i < 34; i++) {
      this.drops.push(new Drop('meso', m.x + rand(-50, 50), m.y - 20 - rand(0, 40), randInt(60, 120)));
    }
    /* 신바람 장비: 별빛 수호자의 관 확정 · 별빛 대검 확률 */
    this.drops.push(new Drop('equip', m.x - 30, m.y - 46, 0, 'star_crown'));
    if (Math.random() < 0.6) this.drops.push(new Drop('equip', m.x + 30, m.y - 46, 0, 'starlight_sword'));
    /* 3-1단계: 장신구 — 별빛 반지 확정 */
    this.drops.push(new Drop('equip', m.x + 4, m.y - 60, 0, 'ring_star'));
    for (const l of rollLoot('boss2')) {
      this.drops.push(new Drop('mat', m.x + rand(-34, 34), m.y - 34, l.n, l.id));
    }
    const p = this.player;
    p.gainExp(m.cfg.exp, this);
    m.removeAt = this.time + 2.4;
    setTimeout(() => {
      const i = this.monsters.indexOf(m);
      if (i >= 0 && m.state === 'dead') this.monsters.splice(i, 1);
    }, 2600);
  },

  /* ---------------- 3차 보스: 유령 선장 루카 ---------------- */
  onBoss3Killed(m) {
    if (this.bossPeace) this.bossPeace.shipwreck = true;
    const calm = !!m.calmed;
    const meta = (typeof Story !== 'undefined') ? Story.bossCalm('boss3') : null;
    this.bossDefeat = calm ? 3.5 : 3.6;
    this.levelFlash = calm ? 0.9 : 1.5;
    this.recordCodex('bosses', 'boss3');
    if (calm) {
      this.shake(2.5); Sound.play('guitar2');
      UI.toast(meta.toast, meta.color);
      this.addFloat(m.x, m.y - m.h - 42, meta.float, meta.color, 21);
      this.addEffect({ type: 'pillar', x: m.x, y: m.y, life: 2.5, maxLife: 2.5, color: '#8fe3dc' });
      for (let i = 0; i < 22; i++) {
        this.addEffect({
          type: 'note', x: m.x + rand(-64, 64), y: m.y - rand(34, 112),
          life: rand(1.6, 2.8), maxLife: 2.8, vx: rand(-14, 14), vy: -28 - rand(0, 24),
          color: i % 2 ? '#9bd8df' : '#b8d7ff', note: i
        });
      }
      this.addSparkle(m.x, m.y - m.h / 2, '#8fe3dc', 30);
      this.addSparkle(m.x - 48, m.y - 32, '#9bd8df', 16);
      if (this.pet) this.addFloat(this.pet.x, this.pet.y - 48, '멍!', '#9bd8df', 15);
      if (typeof Story !== 'undefined') Story.onBossCalmed('boss3');
      if (typeof QuestSystem !== 'undefined') QuestSystem.event('boss', 'boss3', 1);
    } else {
      this.shake(15); Sound.play('boss2die');
      UI.toast('유령 선장 루카가 안개 속으로 사라졌어요', '#c8d8e0');
      this.addFloat(m.x, m.y - m.h - 42, 'GHOST CAPTAIN DOWN!', '#c8d8e0', 20);
      for (let i = 0; i < 5; i++) this.addEffect({ type: 'levelup', x: m.x + rand(-44, 44), y: m.y - rand(10, 60), life: 1.4, maxLife: 1.4 });
      this.addSparkle(m.x, m.y - m.h / 2, '#c8d8e0', 42);
    }
    for (let i = 0; i < 38; i++) {
      this.drops.push(new Drop('meso', m.x + rand(-54, 54), m.y - 24 - rand(0, 42), randInt(75, 145)));
    }
    /* 진정과 처치 모두 선장의 모자는 확정, 검은 추가 확률로 남긴다 */
    this.drops.push(new Drop('equip', m.x - 30, m.y - 48, 0, 'captain_hat'));
    if (Math.random() < 0.4) this.drops.push(new Drop('equip', m.x + 30, m.y - 48, 0, 'tide_sword'));
    for (const l of rollLoot('boss3')) this.drops.push(new Drop('mat', m.x + rand(-38, 38), m.y - 34, l.n, l.id));
    this.player.gainExp(m.cfg.exp, this);
    m.removeAt = this.time + 2.5;
    setTimeout(() => {
      const i = this.monsters.indexOf(m);
      if (i >= 0 && m.state === 'dead') this.monsters.splice(i, 1);
    }, 2700);
  },

  /* ---------------- 3차 레이드: 시간의 수호자 크로노스 ---------------- */
  onBoss4Killed(m) {
    if (this.bossPeace) this.bossPeace.sanctum = true;
    const calm = !!m.calmed;
    const meta = (typeof Story !== 'undefined') ? Story.bossCalm('boss4') : null;
    this.bossDefeat = 4.0;
    this.levelFlash = calm ? 1.0 : 1.6;
    this.recordCodex('bosses', 'boss4');
    if (calm) {
      this.shake(3);
      Sound.play('resonance');
      UI.toast(meta.toast, meta.color);
      this.addFloat(m.x, m.y - m.h - 44, meta.float, meta.color, 22);
    } else {
      this.shake(18);
      Sound.play('bossdie');
      UI.toast('시간의 수호자 크로노스가 톱니로 흩어졌어요', '#ffe6a0');
      this.addFloat(m.x, m.y - m.h - 44, 'TIME GUARDIAN DOWN!', '#ffe6a0', 21);
    }
    this.addEffect({ type: 'pillar', x: m.x, y: m.y, life: 2.6, maxLife: 2.6, color: '#ffe6a0' });
    this.addEffect({ type: 'holyCross', x: m.x, y: m.y - m.h * 0.5, life: 1.2, maxLife: 1.2, color: '#fff2c0', big: true });
    for (let i = 0; i < 10; i++) {
      this.addEffect({
        type: 'note', x: m.x + rand(-70, 70), y: m.y - rand(30, 120),
        life: rand(1.6, 2.8), maxLife: 2.8, vx: rand(-14, 14), vy: -26 - rand(0, 24),
        color: i % 3 ? '#ffe6a0' : '#cfe4ff', note: i
      });
    }
    this.addSparkle(m.x, m.y - m.h / 2, '#ffe6a0', 40);
    this.addSparkle(m.x, m.y - m.h / 2, '#ffffff', 22);

    for (let i = 0; i < 44; i++) {
      this.drops.push(new Drop('meso', m.x + rand(-60, 60), m.y - 24 - rand(0, 48), randInt(90, 170)));
    }
    /* 시간의 수호자 세트 — 관·반지는 확정, 검·망토는 높은 확률 (제11장 최종 결전은 완료 보상으로 지급) */
    if (!m.finalRaidDone) {
      this.drops.push(new Drop('equip', m.x - 34, m.y - 48, 0, 'chrono_hat'));
      this.drops.push(new Drop('equip', m.x + 34, m.y - 48, 0, 'chrono_ring'));
      if (Math.random() < 0.6) this.drops.push(new Drop('equip', m.x - 8, m.y - 66, 0, 'chrono_sword'));
      if (Math.random() < 0.7) this.drops.push(new Drop('equip', m.x + 8, m.y - 66, 0, 'chrono_cape'));
    }
    for (const l of rollLoot('boss4')) {
      this.drops.push(new Drop('mat', m.x + rand(-40, 40), m.y - 34, l.n, l.id));
    }
    if (typeof Story !== 'undefined') Story.onBossCalmed('boss4');
    if (typeof QuestSystem !== 'undefined') QuestSystem.event('boss', 'boss4', 1);
    this.player.gainExp(m.cfg.exp, this);
    m.removeAt = this.time + 2.8;
    setTimeout(() => {
      const i = this.monsters.indexOf(m);
      if (i >= 0 && m.state === 'dead') this.monsters.splice(i, 1);
    }, 3000);
  },

  emitShockwave(x, y, dmg, fromJump) {
    for (const dir of [-1, 1]) {
      const hz = {
        kind: 'shock', x: x + dir * 52, y, dir, speed: 430,
        w: 30, h: 20, dmg, life: 2.6, maxLife: 2.6, hit: false
      };
      this.hazards.push(hz);
      if (typeof Net !== 'undefined') Net.shareHazard(hz, this);
    }
    this.addFloat(x, y - 96, '쿠웅!', fromJump ? '#ffcf6a' : '#ffa04a', 18);
  },

  onLevelUp() {
    const p = this.player;
    this.levelFlash = 1.1;
    this.addEffect({ type: 'levelup', x: p.x, y: p.y, life: 1.5, maxLife: 1.5 });
    this.addSparkle(p.x, p.y - 40, '#ffe06a', 30);
    UI.toast(`LEVEL UP!  Lv.${p.level}  (기본 성장 · 최대HP +${HP_PER_LEVEL})`, '#ffe06a');
    Sound.play('levelup');
    if (!p.job && p.level >= JOB_LEVEL) {
      UI.toast(`Lv.${JOB_LEVEL} 달성! J 키로 1차 전직을 할 수 있어요`, '#ffd9a0');
    } else if (p.job && !p.job2 && p.level >= JOB2_LEVEL) {
      const j2 = (typeof JOBS2 !== 'undefined') ? JOBS2[job2For(p.job)] : null;
      UI.toast(`Lv.${JOB2_LEVEL} 달성! J 키로 2차 전직(${j2 ? j2.name : ''})을 할 수 있어요`, '#ffd9a0');
    } else if (p.job2 && !p.job3 && p.level >= JOB3_LEVEL) {
      const j3 = (typeof JOBS3 !== 'undefined') ? JOBS3[job3For(p.job2)] : null;
      UI.toast(`Lv.${JOB3_LEVEL} 달성! J 키로 3차 전직(${j3 ? j3.name : ''})과 U 궁극기가 열려요`, '#ffe6a0');
    }
    this.saveGame();
  },

  onPlayerDeath() {
    const p = this.player;
    /* 3단계 — 마리(1순위) · 은동이의 부활 인연: 도전당 1회 */
    const rate = p.bondRevive;
    if (rate > 0 && !p.bondReviveUsed && p.mapId !== 'town') {
      p.bondReviveUsed = true;
      p.dead = false;
      p.hp = Math.max(1, Math.round(p.maxHp * rate));
      p.mp = Math.max(p.mp, Math.round(p.maxMp * 0.25));
      p.invuln = 3.0;
      this.addEffect({ type: 'healWave', x: p.x, y: p.y - 6, life: 1.1, maxLife: 1.1, color: '#a8ffc8' });
      this.addEffect({ type: 'pillar', x: p.x, y: p.y, life: 1.0, maxLife: 1.0, color: '#ffe6a0' });
      this.addFloat(p.x, p.y - 104, `부활 +${Math.round(p.maxHp * rate)} HP`, '#a8ffc8', 16);
      this.shake(6);
      if (typeof Sound !== 'undefined') Sound.play('heal');
      if (typeof UI !== 'undefined') UI.toast(rate >= 0.4 ? '은동이의 이름표가 울려요 — 다시 일어나요' : '마리의 손신호 — 쓰러진 유준을 깨워요', '#a8ffc8');
      this.saveGame();
      return;
    }
    this.player.dead = true;
    this.paused = true;
    UI.openDeath();
    this.saveGame();
  },

  revive() {
    const p = this.player;
    p.dead = false;
    p.deaths++;
    p.mapId = 'town';
    p.x = MAPS.town.start.x;
    p.y = MAPS.town.start.y;
    p.hp = p.maxHp;
    p.mp = p.maxMp;
    p.vx = 0; p.vy = 0;
    p.invuln = 2;
    this.buildMonsters();
    if (this.pet) this.pet.placeNear(this);
    this.camera.x = 0;
    this.paused = false;
    UI.panel = null;
    document.getElementById('deathwin').classList.remove('show');
    UI.toast('단풍마을로 돌아왔어요', '#cfe8ff');
    this.saveGame();
  },

  saveGame() {
    if (!this.player || this.resetting) return;
    Save.write(this.player.toSave());
  },

  /* ---------------- 3-2단계: 협동 동기화 도우미 ---------------- */
  /** 남이 시뮬레이션 중인 몬스터(내 화면은 스냅샷을 그리는 유령)인가 */
  netGhost(m) {
    return !!(typeof Net !== 'undefined' && Net.active && m && m.netRemote);
  },

  /* ---------------- BGM ---------------- */
  /** 현재 맵·상황에 맞는 BGM 트랙 */
  bgmDesired() {
    const p = this.player;
    const mapId = p.mapId;
    let calm = !!(this.bossPeace && this.bossPeace[mapId]);
    if (!calm) {
      for (const m of this.monsters) {
        if (m.isBoss && (m.calmReady || m.calmed || m.state === 'calm')) { calm = true; break; }
      }
    }
    /* 3단계 — 최종 결전 2·3페이즈는 숨을 죽인 선율로 */
    if (this.raid && this.raid.phase >= 2 && mapId === 'sanctum') calm = true;
    const st = p.story || {};
    const warm = !!(st.ending || (st.pieces && st.pieces.chorus));
    return BGM.trackFor(mapId, { calm, warm });
  },

  /** 연출이 BGM을 덮지 않도록 낮출 정도 (1 = 원래대로) */
  bgmDuckLevel() {
    if (this.finaleSilence > 0) return 0;
    if (this.finaleT > 0) return 0.12;
    if (this.cutin) return 0.4;
    if (this.player && this.player.guitarTimer > 0) return 0.3;
    return 1;
  },

  updateBGM(dt) {
    if (typeof BGM === 'undefined') return;
    BGM.setTrack(this.bgmDesired());
    BGM.setDuck(this.bgmDuckLevel());
    BGM.update(dt);
  },

  /* ---------------- 이펙트 ---------------- */
  addEffect(e) {
    if (!e) return;
    this.effects.push(e);
    const cap = this.fxCap();
    if (this.effects.length > cap) this.trimEffects(cap);
  },
  /** v45 — 이펙트 강도(낮음·보통·높음). 파티클 수와 상한을 함께 조절한다 */
  fxLevel() {
    const i = clamp(this.fxLevelIdx | 0, 0, FX_LEVELS.length - 1);
    return FX_LEVELS[i];
  },
  fxScale() { return this.fxLevel().scale; },
  fxCap() { return this.fxLevel().cap; },
  /** 기준 개수를 강도에 맞게 줄인다 (최소 1) */
  fxN(n) { return Math.max(1, Math.round(n * this.fxScale())); },
  /** 저사양·모바일 자동 하향 — 첫 실행에서만 적용된다 */
  autoFxLevel() {
    const coarse = typeof navigator !== 'undefined' && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent || '');
    return coarse ? 0 : 1;
  },
  loadFxLevel() {
    try {
      const raw = localStorage.getItem(FX_STORE_KEY);
      if (raw !== null) {
        const i = FX_LEVELS.findIndex(l => l.id === raw);
        if (i >= 0) return i;
        const n = parseInt(raw, 10);
        if (isFinite(n)) return clamp(n, 0, FX_LEVELS.length - 1);
      }
    } catch (e) { /* 저장소를 못 읽어도 기본값으로 */ }
    return this.autoFxLevel();
  },
  setFxLevel(i, silent) {
    this.fxLevelIdx = clamp(i | 0, 0, FX_LEVELS.length - 1);
    try { localStorage.setItem(FX_STORE_KEY, FX_LEVELS[this.fxLevelIdx].id); } catch (e) { /* 무시 */ }
    if (!silent) {
      const lv = FX_LEVELS[this.fxLevelIdx];
      UI.toast(`스킬 이펙트 강도 — ${lv.name}`, '#bff2ff');
      Sound.play('select');
    }
    /* 상한이 줄었으면 바로 정리 */
    if (this.effects.length > this.fxCap()) this.trimEffects(this.fxCap());
    return this.fxLevelIdx;
  },
  cycleFxLevel() {
    return this.setFxLevel((this.fxLevelIdx + 1) % FX_LEVELS.length);
  },
  /** 상한을 넘으면 값싼 파티클부터 버린다 — 피해 숫자·문구는 남긴다 */
  trimEffects(cap) {
    const cheap = { spark: 1, dust: 1, sparkle: 1, shard: 1, cloud: 1, dashTrail: 1 };
    let guard = this.effects.length + 4;
    while (this.effects.length > cap && guard-- > 0) {
      let idx = -1;
      for (let i = 0; i < this.effects.length; i++) {
        if (cheap[this.effects[i].type]) { idx = i; break; }
      }
      if (idx < 0) idx = 0;
      this.effects.splice(idx, 1);
    }
  },
  addDamage(x, y, dmg, crit, color) {
    this.addEffect({ type: 'damage', x, y, text: String(dmg), crit, color, life: 0.85, maxLife: 0.85, vx: rand(-12, 12) });
  },
  addFloat(x, y, text, color, size) {
    this.addEffect({ type: 'float', x, y, text, color, size, life: 0.95, maxLife: 0.95 });
  },
  addHitSpark(x, y, big, attr) {
    const kind = attr || 'physical';
    this.addEffect({ type: 'hit', x, y, life: 0.28, maxLife: 0.28, big, attr: kind });
    /* 짧게 겹치는 백색/속성 충격 링 — 플레이어 타격은 하늘·청록으로 통일 */
    const ringCol = kind === 'magic' ? '#d8e8ff' : kind === 'arrow' ? '#c8ffe8' : kind === 'melody' ? '#d8f4ff' : kind === 'holy' ? '#fff6d8' : '#d8f6ff';
    this.addEffect({ type: 'shockRing', x, y, life: 0.24, maxLife: 0.24, r: big ? 24 : 15, color: ringCol, thin: true });
    /* v45 — 타격 지점 섬광 (플레이어 스킬타·3타에만) */
    if (big) this.fxHitFlare(x, y, kind, true);
  },
  /* 강한 착지·스킬 적중 — 속성 스파크 + 발밑 먼지 */
  addImpact(x, y, attr, big) {
    const kind = attr || 'physical';
    const cols = kind === 'magic' ? ['#d8e8ff', '#ffffff', '#a8c8ff'] : kind === 'arrow' ? ['#a8ffd2', '#ffffff', '#8ef2c0'] : kind === 'holy' ? ['#ffffff', '#fff2c0', '#ffdf8a'] : ['#d8f6ff', '#ffffff', '#bff2ff'];
    const n = this.fxN(big ? 8 : 5);
    for (let i = 0; i < n; i++) {
      this.addEffect({
        type: 'spark', x: x + rand(-8, 8), y: y - rand(2, 16),
        vx: rand(-150, 150), vy: rand(-180, -40),
        life: rand(0.22, 0.4), maxLife: 0.4, color: cols[i % cols.length], len: 8, big
      });
    }
    for (let i = 0; i < this.fxN(big ? 5 : 3); i++) {
      this.addEffect({
        type: 'dust', x: x + rand(-12, 12), y: y - 3,
        life: rand(0.32, 0.5), maxLife: 0.5,
        vx: rand(-70, 70), vy: rand(-45, -8)
      });
    }
  },
  addSlashSpark(x, y, kind, step) {
    if (Math.random() < 0.6) this.addEffect({ type: 'hit', x: x + rand(-16, 16), y: y + rand(-12, 12), life: 0.2, maxLife: 0.2, big: kind === 'skill' || step === 3 });
  },
  addJumpCloud(x, y, dir) {
    for (let i = 0; i < 11; i++) {
      this.addEffect({
        type: 'cloud', x: x + rand(-8, 8), y: y + rand(-8, 6),
        life: rand(0.32, 0.58), maxLife: 0.58,
        vx: rand(-130, 130) - dir * 45, vy: rand(-70, 20), r: rand(2, 4.5)
      });
    }
    this.addEffect({ type: 'ring', x, y, life: 0.28, maxLife: 0.28 });
  },
  addDust(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.addEffect({ type: 'dust', x: x + rand(-10, 10), y: y - 2, life: 0.4, maxLife: 0.4, vx: rand(-40, 40), vy: rand(-60, -15) });
    }
  },
  addSparkle(x, y, color, n) {
    n = n || 12;
    for (let i = 0; i < n; i++) {
      this.addEffect({ type: 'sparkle', x, y, life: rand(0.5, 0.9), maxLife: 0.9, vx: rand(-90, 90), vy: rand(-150, -20), color: color || '#fff2b0' });
    }
  },
  addBurst(x, y) {
    for (let i = 0; i < 6; i++) {
      this.addEffect({ type: 'dust', x, y, life: 0.35, maxLife: 0.35, vx: rand(-90, 90), vy: rand(-90, 10) });
    }
  },
  shake(amt) {
    this.shakeAmt = Math.max(this.shakeAmt, amt);
    this.shakeT = 0.18;
  },

  /** 3순위 — 히트스톱 + 화면 흔들림 + 크리티컬 강조를 한 번에 */
  hitStopFx(ms, shakeAmt, crit) {
    /* 이펙트 강도 '낮음'은 화면 흔들림·정지도 함께 줄인다 (멀미·저사양 대응) */
    const lv = this.fxLevel();
    const stopK = lv.id === 'low' ? 0.45 : 1;
    const shakeK = lv.id === 'low' ? 0.4 : 1;
    const d = clamp((ms || 40) * stopK, 0, 60) / 1000;
    this.hitStop = Math.max(this.hitStop, d);
    if (shakeAmt) this.shake(shakeAmt * shakeK);
    if (crit) {
      this.critFlash = 0.15 * shakeK;
      this.punchT = 0.14 * shakeK;
    }
  },

  /* ============================================================
     v45 — 플레이어 스킬 공통 연출 (밝고 시원한 쪽)
       촬영한 팔레트: 백색 → 청록 → 하늘. 스킬 속성에 맞춰 보조색만 바꾼다.
     ============================================================ */
  fxAttrColors(attr) {
    switch (attr) {
      case 'magic': return ['#ffffff', '#d8e8ff', '#a8c8ff', '#c8a8ff'];
      case 'arrow': return ['#ffffff', '#d8ffe8', '#8ff2d8', '#bfffe0'];
      case 'holy': return ['#ffffff', '#fff6d8', '#c8f0ff', '#ffe6a0'];
      case 'melody': return ['#ffffff', '#d8f4ff', '#ffe9a6', '#c8a8ff'];
      default: return ['#ffffff', '#d8f6ff', '#8fe8ff', '#bff2ff'];
    }
  },
  /** 시전 순간 — 발밑 기운 + 손끝 빛 + 룬의 옅은 잔상 */
  fxCastFlash(p, color) {
    if (!p) return;
    const c = color || '#bff2ff';
    this.addEffect({ type: 'auraOrb', x: p.x, y: p.y - 38, r: 34, color: c, life: 0.32, maxLife: 0.32 });
    this.addEffect({ type: 'rayBurst', x: p.x + p.facing * 12, y: p.y - 42, r: 40, len: 34, rays: 10, color: c, core: '#ffffff', life: 0.26, maxLife: 0.26 });
    this.addEffect({ type: 'runeRing', x: p.x, y: p.y - 6, r: 34, color: c, life: 0.42, maxLife: 0.42, fadeIn: true });
  },
  /** 타격 지점 섬광 — 별 모양 빛살 + 짧은 파편 (플레이어 공격용) */
  fxHitFlare(x, y, attr, big) {
    const cols = this.fxAttrColors(attr);
    const r = big ? 30 : 20;
    this.addEffect({ type: 'rayBurst', x, y, len: r * (big ? 2.2 : 1.7), rays: big ? 12 : 8, color: cols[2], core: '#ffffff', life: big ? 0.3 : 0.22, maxLife: big ? 0.3 : 0.22, spinRate: 0.9 });
    this.addEffect({ type: 'shockRing', x, y, r: r * 1.2, color: cols[1], thin: true, life: 0.24, maxLife: 0.24 });
    if (big) {
      const n = this.fxN(6);
      for (let i = 0; i < n; i++) {
        const a = rand(-Math.PI, Math.PI);
        const sp = rand(120, 260);
        this.addEffect({
          type: 'shard', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, rot: rand(-6, 6),
          color: cols[i % cols.length], len: rand(6, 10), wide: rand(2, 3.4),
          life: rand(0.26, 0.42), maxLife: 0.42
        });
      }
    }
  },
  /** 밝은 파편 흩뿌리기 */
  fxShards(x, y, n, color, spread) {
    const cols = color ? [color] : this.fxAttrColors('physical');
    const cnt = this.fxN(n);
    const sp0 = spread || 220;
    for (let i = 0; i < cnt; i++) {
      const a = rand(-Math.PI, Math.PI);
      this.addEffect({
        type: 'shard', x, y, vx: Math.cos(a) * rand(sp0 * 0.45, sp0), vy: Math.sin(a) * rand(sp0 * 0.35, sp0 * 0.8) - 70,
        rot: rand(-8, 8), color: cols[i % cols.length], len: rand(6, 11), wide: rand(2, 3.6),
        life: rand(0.28, 0.5), maxLife: 0.5
      });
    }
  },

  /* ============================================================
     v45 — 보스 연출 (무겁고 어두운 쪽)
       예열은 '바닥 전조 + 어두운 기운'으로 명확하게, 타격 뒤에 큰 잔향을 얹는다.
     ============================================================ */
  bossPalette(b) {
    const t = b && b.type;
    if (t === 'boss') return { ink: 'rgba(18,22,10,0.9)', rim: '#c05a6a', body: 'rgba(16,20,8,0.82)', spark: '#a84a5a' };
    if (t === 'boss2' || t === 'boss_whale') return { ink: 'rgba(20,10,30,0.9)', rim: '#a06ad0', body: 'rgba(16,8,26,0.84)', spark: '#8a4ab0' };
    if (t === 'boss3' || t === 'boss_mail') return { ink: 'rgba(8,20,24,0.9)', rim: '#5aa0b0', body: 'rgba(6,16,22,0.84)', spark: '#4a8a9a' };
    if (t === 'boss_water') return { ink: 'rgba(10,22,18,0.9)', rim: '#7a9a4a', body: 'rgba(8,18,14,0.84)', spark: '#6a8a3a' };
    return { ink: 'rgba(24,6,18,0.92)', rim: '#c05a6a', body: 'rgba(20,4,14,0.86)', spark: '#d06a7a' };
  },
  /** 예열 전조 — 바닥 문양 + 모으는 어두운 기운. 이펙트가 아니라 '읽히는' 표식이다 */
  fxBossTell(b, kind, o) {
    o = o || {};
    const pal = this.bossPalette(b);
    const x = o.x != null ? o.x : b.x;
    const y = o.y != null ? o.y : b.y;
    const r = o.r || 62;
    const life = o.life || 0.8;
    this.addEffect({ type: 'sigil', x, y: y - 4, r, owner: 'boss', color: pal.rim, life, maxLife: life, linger: true, dir: -1 });
    this.addEffect({ type: 'auraOrb', x: o.ay != null ? o.ay : x, y: (o.ay != null ? o.ay : y) - (o.lift != null ? o.lift : 54), r: 30, dark: true, color: pal.rim, life, maxLife: life });
    if (kind === 'slam' || kind === 'jump' || kind === 'anchor' || kind === 'pendulum') {
      /* 땅으로 모이는 검은 기운 */
      const n = this.fxN(8);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        this.addEffect({
          type: 'shard', x: x + Math.cos(a) * r * 0.85, y: y - 4 + Math.sin(a) * r * 0.3,
          vx: -Math.cos(a) * 46, vy: -Math.sin(a) * 18 - rand(10, 40), dark: true, color: pal.spark, rim: pal.rim,
          len: rand(5, 9), wide: 2.4, rot: rand(-3, 3), life: life * 0.9, maxLife: life * 0.9, delay: rand(0, life * 0.5)
        });
      }
    }
  },
  /** 보스 강타 착지 — 어두운 파동 + 갈라진 땅 + 잔해. 큰 잔향을 남긴다 */
  fxBossSlam(b, big) {
    const pal = this.bossPalette(b);
    const x = b.x, y = b.y;
    this.addEffect({ type: 'darkWave', x, y: y - 6, r: big ? 190 : 140, color: pal.rim, body: pal.body, seed: rand(0, 6), life: big ? 0.62 : 0.48, maxLife: big ? 0.62 : 0.48 });
    this.addEffect({ type: 'darkWave', x, y: y - 6, r: big ? 260 : 190, color: pal.rim, body: pal.body, seed: rand(0, 6), life: big ? 0.8 : 0.64, maxLife: big ? 0.8 : 0.64, delay: 0.07 });
    this.addEffect({ type: 'crack', x, y: y - 4, r: big ? 150 : 110, color: pal.spark, branches: big ? 6 : 4, seed: rand(1, 9), life: 1.05, maxLife: 1.05 });
    const n = this.fxN(big ? 11 : 7);
    for (let i = 0; i < n; i++) {
      this.addEffect({
        type: 'shard', x: x + rand(-24, 24), y: y - rand(0, 24), vx: rand(-240, 240), vy: rand(-330, -120),
        dark: true, color: pal.spark, rim: pal.rim, len: rand(7, 13), wide: rand(2, 4), rot: rand(-7, 7),
        life: rand(0.35, 0.6), maxLife: 0.6
      });
    }
    for (let i = 0; i < this.fxN(big ? 7 : 4); i++) {
      this.addEffect({
        type: 'dust', x: x + rand(-40, 40), y: y - 2, life: rand(0.4, 0.7), maxLife: 0.7,
        vx: rand(-120, 120), vy: rand(-70, -10)
      });
    }
    this.hitStopFx(big ? 55 : 38, 0, false);
  },
  /** 보스 장판 폭발 — 먹색bloom + 자주 파편 */
  fxBossBurst(hz) {
    const pal = hz && hz.pal ? hz.pal : { rim: '#c05a6a', body: 'rgba(20,4,14,0.86)', spark: '#d06a7a' };
    const x = hz.x, y = hz.y - 24, r = hz.r || 60;
    this.addEffect({ type: 'darkWave', x, y: hz.y, r: r * 1.5, color: pal.rim, body: pal.body, seed: rand(0, 6), life: 0.5, maxLife: 0.5 });
    this.addEffect({ type: 'crack', x, y: hz.y - 2, r: r * 0.9, color: pal.spark, branches: 4, seed: rand(1, 9), life: 0.8, maxLife: 0.8 });
    for (let i = 0; i < this.fxN(8); i++) {
      this.addEffect({
        type: 'shard', x: x + rand(-r * 0.35, r * 0.35), y: y - rand(0, 30), vx: rand(-190, 190), vy: rand(-280, -90),
        dark: true, color: pal.spark, rim: pal.rim, len: rand(6, 11), wide: rand(2, 3.4), rot: rand(-6, 6),
        life: rand(0.32, 0.55), maxLife: 0.55
      });
    }
  },
  /** 보스 탄 발사 — 총구 어두운 섬광 + 검은 파편 꼬리 */
  fxBossBolt(b, x, y, color) {
    const pal = this.bossPalette(b);
    this.addEffect({ type: 'auraOrb', x, y, r: 24, dark: true, color: color || pal.rim, life: 0.26, maxLife: 0.26 });
    this.addEffect({ type: 'shockRing', x, y, r: 16, color: pal.rim, thin: true, life: 0.22, maxLife: 0.22 });
    for (let i = 0; i < this.fxN(4); i++) {
      const a = rand(-0.6, 0.6);
      this.addEffect({
        type: 'shard', x, y, vx: rand(-70, 70), vy: rand(-70, 40), dark: true, color: pal.spark, rim: pal.rim,
        len: rand(4, 7), wide: 2, rot: rand(-4, 4), life: rand(0.18, 0.32), maxLife: 0.32
      });
    }
  },
  /** 보스 소환 — 발밑에서 열리는 어두운 문 */
  fxBossSummon(b, x, y, color) {
    const pal = this.bossPalette(b);
    this.addEffect({ type: 'sigil', x, y: y - 4, r: 52, owner: 'boss', color: color || pal.rim, life: 0.7, maxLife: 0.7, linger: true });
    this.addEffect({ type: 'auraOrb', x, y: y - 50, r: 32, dark: true, color: color || pal.rim, life: 0.7, maxLife: 0.7 });
    for (let i = 0; i < this.fxN(6); i++) {
      this.addEffect({
        type: 'shard', x: x + rand(-22, 22), y: y - rand(4, 40), vx: rand(-30, 30), vy: rand(-90, -30),
        dark: true, color: pal.spark, rim: pal.rim, len: rand(4, 8), wide: 2.2, rot: rand(-3, 3),
        life: rand(0.4, 0.7), maxLife: 0.7, delay: rand(0, 0.3)
      });
    }
  },
  toast(msg, color) { UI.toast(msg, color); },

  updateEffects(dt) {
    for (let i = this.effects.length - 1; i >= 0; i--) {
      const e = this.effects[i];
      /* 지연 연출 — 앞선 겹이 퍼진 뒤에 나타난다 */
      if (e.delay > 0) { e.delay -= dt; if (e.delay > 0) continue; }
      e.life -= dt;
      if (e.type === 'dust') { e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 220 * dt; }
      if (e.type === 'sparkle') { e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 180 * dt; }
      if (e.type === 'spark') { e.x += e.vx * dt; e.y += e.vy * dt; e.vx *= 0.94; e.vy += 90 * dt; }
      if (e.type === 'damage') { e.y -= 26 * dt; e.x += e.vx * dt; }
      if (e.type === 'note') { e.x += e.vx * dt; e.y += e.vy * dt; e.vy *= 0.985; e.vx *= 0.99; }
      if (e.type === 'meteorFall') {
        e.x += e.vx * dt; e.y += e.vy * dt;
        if (e.y > (e.targetY || 9999)) { e.life = 0; }
      }
      if (e.type === 'confetti') { e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 190 * dt; }
      /* v45 — 파편과 떠도는 기운 */
      if (e.type === 'shard') { e.x += e.vx * dt; e.y += e.vy * dt; e.vy += 430 * dt; e.vx *= 0.985; }
      if (e.type === 'wisp') { e.x += e.vx * dt; e.y += e.vy * dt; e.vy -= 16 * dt; e.vx *= 0.99; }
      if (e.life <= 0) this.effects.splice(i, 1);
    }
    for (const t of UI.toasts) t.life -= dt;
    UI.toasts = UI.toasts.filter(t => t.life > 0);
  },

  /* ---------------- 클릭 ---------------- */
  onClick(e) {
    BGM.unlock();
    /* 3-2단계 — 채팅 입력창을 누른 것은 게임 클릭이 아니다 */
    if (e && e.target && e.target.id === 'chatinput') return;
    const rect = this.canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) / rect.width * GAME_W;
    const my = (e.clientY - rect.top) / rect.height * GAME_H;
    /* 2단계 — 컷신 대사창이 열려 있으면 클릭은 대사 진행/건너뛰기 전용 */
    if (typeof Cutscene !== 'undefined' && Cutscene.active) {
      Cutscene.onClick(mx, my);
      return;
    }
    if (this.prologuePending) { this.tryPrologue(); return; }
    // HUD 버튼
    for (const r of UI.rects) {
      if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) {
        this.hudAction(r.action);
        return;
      }
    }
    if (my > HUD_Y - 2) return;
    if (UI.panel) return;
    // 입질 중 클릭 = 낚아채기
    if (this.fish.state === 'bite') { this.hookFish(); return; }
    if (this.fish.state !== 'idle') return;
    // 모닥불 클릭
    const cfHit = MAPS[this.player.mapId].campfire;
    const wxc = mx + this.camera.x;
    if (cfHit && Math.abs(wxc - cfHit.x) < 78 && my > cfHit.y - 100 && my < cfHit.y + 16) {
      if (this.nearCampfire()) this.tryCampfire();
      else UI.toast('모닥불 가까이 가야 해요', '#ffd9a0');
      return;
    }
    // 수호 단풍나무 클릭 — 제6장 악보 찾기
    const gdHit = MAPS[this.player.mapId].guardian;
    if (gdHit && Math.abs(wxc - gdHit.x) < 92 && my > gdHit.y - 190 && my < gdHit.y + 12) {
      if (this.nearGuardian() && typeof Story !== 'undefined' && Story.canFindScore()) { Story.findScore(); return; }
      if (this.nearGuardian() && typeof Story !== 'undefined' && Story.state().ch === 6) {
        UI.toast('단풍나무가 조용히 잎을 흔들어요', '#ffe9a6');
      }
    }
    // 낚시터 클릭 = 낚시 시작
    const f = MAPS[this.player.mapId].fishing;
    if (f) {
      const wx0 = mx + this.camera.x;
      if (wx0 > f.waterX - 20 && wx0 < f.waterX + f.waterW + 20 && my > f.y - 150) {
        if (this.fishingZone()) { this.startFishing(); return; }
        UI.toast('부두 위에서 낚시할 수 있어요', '#ffd9a0');
        return;
      }
    }
    // 3번 — 내 집 텃밭 클릭
    const homeMap = MAPS[this.player.mapId];
    if (homeMap.id === 'my_home' && homeMap.home) {
      const wxc = mx + this.camera.x;
      const plots = homeMap.home.plots || [];
      for (let i = 0; i < plots.length; i++) {
        if (Math.abs(wxc - plots[i].x) < 40 && my > plots[i].y - 90 && my < plots[i].y + 26) {
          if (Math.abs(this.player.x - plots[i].x) < 110) UI.openHome('garden', i);
          else UI.toast('텃밭 가까이 가야 해요', '#ffd9a0');
          return;
        }
      }
    }
    // 3번 — 집 안 트로피 선반 · 가구 클릭
    if (homeMap.id === 'home_room') {
      const wxc = mx + this.camera.x;
      const sh = homeMap.homeRoom && homeMap.homeRoom.shelf;
      if (sh && Math.abs(wxc - sh.x) < 150 && my > sh.y - 60 && my < sh.y + 70) {
        if (Math.abs(this.player.x - sh.x) < 200) this.trophyTalk();
        else UI.toast('선반 가까이 가야 해요', '#ffd9a0');
        return;
      }
      const slots = (homeMap.homeRoom && homeMap.homeRoom.slots) || {};
      for (const slot of HOME_SLOTS) {
        const pos = slots[slot.id];
        if (!pos) continue;
        if (Math.abs(wxc - pos.x) < 70 && my > pos.y - 210 && my < pos.y + 14) {
          if (Math.abs(this.player.x - pos.x) < 120) UI.openHome('furn');
          else UI.toast('가구 가까이 가야 해요', '#ffd9a0');
          return;
        }
      }
    }
    // NPC 클릭
    const wx = mx + this.camera.x;
    const npc = MAPS[this.player.mapId].npcs.find(n =>
      Math.abs(wx - n.x) < 44 && my > n.y - 92 && my < n.y + 8);
    if (npc) {
      if (Math.abs(this.player.x - npc.x) < 120) UI.openNpc(npc);
      else UI.toast('조금 더 가까이 가야 해요', '#ffd9a0');
    }
  },

  hudAction(action) {
    if (action === 'mute') {
      Sound.muted = !Sound.muted;
      Sound.init(); Sound.resume();
      if (!Sound.muted) Sound.play('select');
      UI.toast(Sound.muted ? '사운드 꺼짐' : '사운드 켜짐', '#ffe9b8');
      this.saveGame();
    } else if (action === 'bgm') {
      BGM.unlock();
      const muted = BGM.toggle();
      if (muted) UI.toast('BGM 꺼짐 · 효과음은 그대로', '#ffe9b8');
      else UI.toast('BGM 켜짐 · ' + (BGM.TRACKS[BGM.track] || {}).name, '#ffe9b8');
      this.saveGame();
    } else if (action === 'reset') {
      document.getElementById('confirmwin').classList.add('show');
      this.paused = true;
    } else if (action.startsWith('potion:')) {
      this.usePotion(action.split(':')[1]);
    } else if (action === 'food') {
      this.useFood();
    } else if (action === 'bark') {
      if (this.pet) this.pet.bark(this);
    } else if (action === 'melody') {
      this.playMelody();
    } else if (action === 'js1') {
      this.castJobSkill(0);
    } else if (action === 'js2') {
      this.castJobSkill(1);
    } else if (action === 'js3') {
      this.castJobSkill(2);
    } else if (action === 'js4') {
      this.castJobSkill(3);
    } else if (action === 'home') {
      if (UI.panel === 'home') UI.closePanel();
      else UI.openHome();
    } else if (action === 'craft') {
      if (UI.panel === 'craft') UI.closePanel();
      else UI.openCraft();
    } else if (action === 'dex') {
      if (UI.panel === 'dex') UI.closePanel();
      else UI.openDex();
    } else if (action === 'job') {
      if (UI.panel === 'job') UI.closePanel();
      else UI.openJobSelect();
    } else if (action === 'save') {
      if (UI.panel === 'save') UI.closePanel();
      else UI.openSave();
    } else if (action === 'multi') {
      if (UI.panel === 'multi') UI.closePanel();
      else UI.openMulti();
    }
  },

  /* ---------------- 3-1단계: 세이브 내보내기 / 불러오기 ---------------- */
  /** 현재 세이브를 코드 문자열로 */
  exportCode() {
    if (!this.player) return '';
    const data = this.player.toSave();
    return (typeof Save !== 'undefined' && Save.encode) ? Save.encode(data) : '';
  },
  /** 코드 검증 → { ok, data, player, summary } */
  decodeCode(code) {
    return (typeof Save !== 'undefined' && Save.decode) ? Save.decode(code) : { ok: false, error: '세이브 코드를 읽을 수 없어요' };
  },
  /** 검증된 세이브를 실제로 적용 (확인 후 호출) */
  applySaveData(data) {
    if (!data) return false;
    this.resetting = true;          // beforeunload의 자동 저장이 덮어쓰지 않도록 잠근다
    Save.write(data);
    setTimeout(() => location.reload(), 120);
    return true;
  },

  /* ---------------- 렌더 ---------------- */
  draw() {
    const ctx = this.ctx;
    const map = MAPS[this.player.mapId];
    let camX = this.camera.x;
    let shakeX = 0, shakeY = 0;
    if (this.shakeT > 0) {
      const k = this.shakeT / 0.18;
      shakeX = rand(-1, 1) * this.shakeAmt * k;
      shakeY = rand(-1, 1) * this.shakeAmt * k;
    }

    ctx.save();
    ctx.translate(Math.round(shakeX), Math.round(shakeY));
    /* 크리티컬 순간의 미세 줌 펀치 */
    if (this.punchT > 0) {
      const pk = this.punchT / 0.14;
      const z = 1 + 0.016 * pk;
      ctx.translate(GAME_W / 2, VIEW_BOTTOM / 2);
      ctx.scale(z, z);
      ctx.translate(-GAME_W / 2, -VIEW_BOTTOM / 2);
    }
    const cam = { x: camX + shakeX * 0.4 };

    Art.drawBackground(ctx, map, cam, this.time);
    Art.drawGround(ctx, map, cam, this.time);
    Art.pond(ctx, map, cam, this.time, this.fish.state);

    // 보스 컷인 중에는 배경 원화만 남기고 월드 오브젝트는 그리지 않는다
    const cine = !!this.cutin;

    // 마을 소품 (뒤) — 원화 배경에는 집이 이미 그려져 있으므로 중복 생략
    const artBgOn = Art.hasArtBackground(map);
    for (const d of map.deco) {
      if (d.type === 'house') {
        if (!artBgOn) Art.house(ctx, d.x, d.y, d.s || 1, cam, this.time);
      }
    }
    if (map.id === 'town') Art.drawTownBuildings(ctx, map, cam, this.time, this.player.town.lv);
    /* 3번 — 유준의 오두막: 집·텃밭·우편함 */
    if (map.id === 'my_home') {
      const hd = map.home || {};
      if (hd.cabin) Art.house(ctx, hd.cabin.x, hd.cabin.y, hd.cabin.s || 1.4, cam, this.time);
      if (hd.mailbox) Art.drawHomeMailbox(ctx, hd.mailbox, cam, this.time);
    }
    if (map.id === 'home_room') Art.drawHomeRoom(ctx, map, cam, this.time, this.player);
    for (const d of map.deco) {
      if (d.type === 'fence') Art.fence(ctx, d.x, d.y, cam, d.n || 3);
    }
    // 덤불 (집 안·시계탑 내부에는 풀이 없다)
    const sc = Art.ensureScenery(map);
    const indoor = map.interior || map.id === 'clocktower' || map.id === 'sanctum';
    const pondX = map.fishing ? [map.fishing.waterX - 30, map.fishing.waterX + map.fishing.waterW + 30] : null;
    for (const b of (indoor ? [] : sc.bushes)) {
      const x = b.x - cam.x;
      if (x < -60 || x > GAME_W + 60) continue;
      if (pondX && b.x > pondX[0] && b.x < pondX[1]) continue;
      Art.bush(ctx, x, map.groundY, b.s, this.time, b.ph);
    }

    if (!cine) {
    Art.drawPlatforms(ctx, map, cam);

    // 수호 단풍나무 · 모닥불
    if (map.guardian) {
      const bloom = (this.player.story && this.player.story.bloom) || 1;
      Art.guardianTree(ctx, map.guardian.x, map.guardian.y, cam, this.time, bloom);
    }
    if (map.campfire) {
      Art.campfire(ctx, map.campfire.x, map.campfire.y, cam, this.time, !!this.nearCampfire(), !!(this.player.story && this.player.story.firstFire));
    }
    if (map.questBoard) {
      Art.drawQuestBoard(ctx, map.questBoard, cam, this.time, !!this.nearQuestBoard());
    }

    /* 4-3 — 합주에 모인 주민 실루엣 (배경 쪽, 캐릭터 뒤) */
    for (const s of this.silhouettes) {
      if (s.k > 0) Art.silhouette(ctx, s.x - cam.x, s.y, s.s, s.k, this.time, s.clap);
    }

    for (const l of map.ladders) Art.drawLadder(ctx, l, cam, this.time, map);

    for (const d of map.deco) {
      if (d.type === 'lamp') Art.lamp(ctx, d.x, d.y, cam, this.time);
      if (d.type === 'hangHouse') Art.hangHouse(ctx, d, cam, this.time);
      if (d.type === 'hangLamp') Art.hangLamp(ctx, d, cam, this.time);
      if (d.type === 'sign') Art.signpost(ctx, d.x, d.y, cam, d.text);
      if (d.type === 'cauldron') Art.cauldron(ctx, d.x, d.y, cam, this.time);
      if (['buoy', 'anchor', 'driftwood', 'lighthouse', 'mast', 'lifeboat'].includes(d.type)) Art.coastProp(ctx, d, cam, this.time);
      if (['saleBox', 'shoeRack', 'practiceBoard', 'sluice'].includes(d.type)) Art.storyProp(ctx, d, cam, this.time);
    }

    /* 2단계 — 신규 거점 이야기 지점 (수문·묘목·유도등·봉투·반송함·종·악보대·매수인 차) */
    if (map.storyProps) {
      const st = this.player.story || {};
      for (const sp of map.storyProps) {
        if (!['rootSluice', 'saplings', 'tideLantern1', 'tideLantern2', 'tideLantern3',
          'envelope1', 'envelope2', 'envelope3', 'postbox', 'bell', 'scoreTable', 'buyerCar',
          'emptyChair', 'workbench', 'returnShip', 'homeMailbox'].includes(sp.id)) continue;
        if (sp.id === 'buyerCar' && !(st.ch === 8 && !st.ch8Buyer)) continue;
        if (/^tideLantern/.test(sp.id) && !(st.lanterns || 0)) { /* 꺼진 등도 그린다 */ }
        Art.storyProp(ctx, { type: sp.id, x: sp.x, y: sp.y }, cam, this.time);
      }
    }

    if (map.id === 'town') Art.townDecor(ctx, map, cam, this.time, this.player.town.lv);

    // 채집 포인트
    for (const g of this.gathers) Art.gatherNode(ctx, g, cam, this.time);

    for (const pt of map.portals) {
      /* 집 문은 그림으로 안내하므로 포탈 소용돌이는 생략 */
      if ((map.id === 'my_home' && pt.to === 'home_room') || (map.id === 'home_room' && pt.to === 'my_home')) continue;
      const near = Math.abs(this.player.x - (pt.x + pt.w / 2)) < 76 &&
        this.player.y > pt.y - 30 && this.player.y < pt.y + pt.h + 20;
      Art.drawPortal(ctx, pt, cam, this.time, near);
    }

    /* 3번 — 마당 텃밭 (6칸) */
    if (map.id === 'my_home') Art.drawHomeGarden(ctx, map, cam, this.time, this.player.home.garden, Date.now());

    // 그림자
    const shadow = (x, y, w) => {
      ctx.fillStyle = 'rgba(20,40,20,0.18)';
      ctx.beginPath();
      ctx.ellipse(x - cam.x, y + 1, w, w * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    // NPC
    for (const n of map.npcs) {
      shadow(n.x, n.y, 16);
      Art.drawNpc(ctx, n, cam, this.time);
      UI.drawInteractHint(ctx, n, cam, this.time, this.player);
    }
    if (map.campfire) UI.drawCampfireHint(ctx, map.campfire, cam, this.time, this.player);

    // 드롭
    for (const d of this.drops) Art.drawDrop(ctx, d, cam, this.time);

    // 보스 지진 파동 / 별빛 탄막 / 장판
    for (const hz of this.hazards) Art.hazard(ctx, hz, hz.x - cam.x, this.time);

    // 플레이어 발사체 (화살)
    for (const s of this.shots) {
      if (s.delay > 0) continue;
      Art.shot(ctx, s, s.x - cam.x, this.time);
    }

    // 몬스터 + 플레이어 (y 정렬)
    const renderables = [];
    for (const m of this.monsters) renderables.push({ y: m.y, kind: 'm', o: m });
    renderables.push({ y: this.player.y, kind: 'p', o: this.player });
    /* 3-2단계 — 같은 방 친구의 캐릭터 */
    if (typeof Net !== 'undefined' && Net.active) {
      for (const rp of Net.renderList()) {
        if (rp.mapId !== this.player.mapId) continue;
        renderables.push({ y: rp.y, kind: 'rp', o: rp });
      }
    }
    if (this.pet && this.pet.ready) renderables.push({ y: this.pet.y, kind: 'pet', o: this.pet });
    renderables.sort((a, b) => a.y - b.y);
    for (const r of renderables) {
      if (r.kind === 'rp') {
        r.o.draw(ctx, cam, this, this.time);
      } else if (r.kind === 'p') {
        shadow(this.player.x, this.player.y, 15);
        Art.drawPlayer(ctx, this.player.x - cam.x, this.player.y, this.player, this.time);
        if (this.player.guitarTimer > 0) {
          Art.guitar(ctx, this.player.x - cam.x, this.player.y, this.player, this.time);
        }
        this.drawNameTag(ctx, this.player.x - cam.x, this.player.y);
      } else if (r.kind === 'pet') {
        shadow(this.pet.x, this.pet.y, 10);
        const petDrawOffsetY = Art.drawPet(ctx, this.pet.x - cam.x, this.pet.y, this.pet, this.time, this.player.petCos.equip) || 0;
        this.drawPetTag(ctx, this.pet.x - cam.x, this.pet.y + petDrawOffsetY, this.pet);
      } else {
        const m = r.o;
        if (m.state === 'dead' && m.deadTimer > 0.5) continue;
        shadow(m.x, m.y, m.w * 0.45);
        if (m.elite && m.state !== 'dead') this.drawEliteAura(ctx, m, cam);
        Art.drawMonster(ctx, m, this.time, cam.x);
        if (m.state !== 'dead') this.drawStatusFx(ctx, m, cam);
        if (m.state !== 'dead' && m.hp < m.maxHp && !m.isBoss) this.drawMonsterHp(ctx, m, cam);
        if (m.isBoss && m.calmReady && !m.calmed) this.drawCalmChoice(ctx, m, cam);
      }
    }

    // 근경 레이어 (캐릭터 앞쪽 잔디·발광 버섯·낙엽)
    Art.drawForeground(ctx, map, cam, this.time);

    // 낚싯줄 · 찌 · 타이밍 게이지
    this.drawFishing(ctx, cam);

    // 이펙트
    for (const e of this.effects) {
      Art.drawEffect(ctx, e, e.x - cam.x, this.time);
    }
    /* v45 — 스킬 이펙트가 깔린 뒤에도 적 탄·장판의 윤곽은 맨 위에서 한 번 더 (판독성) */
    for (const hz of this.hazards) Art.hazardOverlay(ctx, hz, hz.x - cam.x, this.time);
    }

    ctx.restore();

    // 화면 오버레이
    if (this.levelFlash > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.35, this.levelFlash * 0.3);
      ctx.fillStyle = '#fff6c8';
      ctx.fillRect(0, 0, GAME_W, VIEW_BOTTOM);
      ctx.restore();
    }
    if (this.flashRed > 0) {
      ctx.save();
      const g = ctx.createRadialGradient(GAME_W / 2, VIEW_BOTTOM / 2, 120, GAME_W / 2, VIEW_BOTTOM / 2, 520);
      g.addColorStop(0, 'rgba(255,0,0,0)');
      g.addColorStop(1, `rgba(200,20,20,${this.flashRed * 1.8})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, GAME_W, VIEW_BOTTOM);
      ctx.restore();
    }
    /* 크리티컬 순간의 금빛 섬광 */
    if (this.critFlash > 0) {
      ctx.save();
      const kk = clamp(this.critFlash / 0.15, 0, 1);
      const cg = ctx.createRadialGradient(GAME_W / 2, VIEW_BOTTOM / 2, 40, GAME_W / 2, VIEW_BOTTOM / 2, 520);
      cg.addColorStop(0, `rgba(255,252,230,${0.16 * kk})`);
      cg.addColorStop(0.45, `rgba(255,220,120,${0.10 * kk})`);
      cg.addColorStop(1, 'rgba(255,200,60,0)');
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, GAME_W, VIEW_BOTTOM);
      ctx.restore();
    }
    /* 챕터 클리어·전환의 따뜻한 섬광 */
    if (this.chapterFlash > 0) {
      ctx.save();
      const kk = clamp(this.chapterFlash / 1.4, 0, 1);
      ctx.globalAlpha = kk * 0.55;
      const chg = ctx.createRadialGradient(GAME_W / 2, 240, 60, GAME_W / 2, 240, 620);
      chg.addColorStop(0, 'rgba(255,244,200,0.6)');
      chg.addColorStop(0.55, 'rgba(255,196,96,0.22)');
      chg.addColorStop(1, 'rgba(120,60,10,0.30)');
      ctx.fillStyle = chg;
      ctx.fillRect(0, 0, GAME_W, GAME_H);
      ctx.restore();
    }

    /* v15 — 가까운 이야기 지점의 안내 (문짝·신발장·연습판·수문) */
    const spNear = this.nearStoryPoint();
    const storyNow = this.player.story || {};
    const sp = (spNear && spNear.id === 'buyerCar' && !(storyNow.ch === 8 && !storyNow.ch8Buyer && storyNow.ch8Score)) ? null : spNear;
    if (sp && !this.cutin) {
      const sx = sp.x - cam.x;
      const label = sp.id === 'door'
        ? (this.player.story && this.player.story.hinge ? 'F 매각 사진' : 'F 경첩 살펴보기')
        : sp.id === 'sluice'
          ? (this.player.story && this.player.story.sluice ? '수문 열림' : 'F 수문 열기')
          : 'F ' + sp.label;
      ctx.save();
      ctx.font = `bold 11px ${FONT}`;
      ctx.textAlign = 'center';
      const w = ctx.measureText(label).width + 18;
      ctx.fillStyle = 'rgba(255,245,214,0.95)';
      ctx.fillRect(sx - w / 2, sp.y - 108, w, 21);
      ctx.fillStyle = '#c69a57';
      ctx.fillRect(sx - w / 2, sp.y - 108, w, 2);
      ctx.fillStyle = '#55402b';
      ctx.fillText(label, sx, sp.y - 93);
      ctx.restore();
    }

    // UI (보스 컷인 중에는 화면을 비워 연출에 집중)
    if (!this.cutin) {
      UI.drawMinimap(ctx, this);
      UI.drawStoryTracker(ctx, this);
      UI.drawBossBar(ctx, this);
      if (typeof UI.drawRaidHud === 'function') UI.drawRaidHud(ctx, this);
      UI.drawBuffs(ctx, this);
      UI.drawHUD(ctx, this);
      UI.drawToasts(ctx);
      UI.drawStoryBanner(ctx, this);
    }
    UI.drawBossCutin(ctx, this);

    // 조작 안내 (첫 14초 · 컷인 중에는 숨김)
    if (this.time < 14 && !this.cutin) {
      const a = this.time < 10 ? 1 : (14 - this.time) / 4;
      ctx.save();
      ctx.globalAlpha = a * 0.85;
      ctx.textAlign = 'left';
      ctx.font = `12px ${FONT}`;
      /* v15 — 게임 타이틀 (《한 박 너머》 · 단풍마을의 마지막 소절) */
      ctx.textAlign = 'left';
      ctx.font = `bold 26px ${FONT}`;
      ctx.fillStyle = 'rgba(255,238,196,0.96)';
      ctx.fillText(`《${GAME_TITLE}》`, 20, HUD_Y - 202);
      ctx.font = `bold 11px ${FONT}`;
      ctx.fillStyle = 'rgba(255,206,140,0.9)';
      ctx.fillText(GAME_SUBTITLE, 24, HUD_Y - 184);
      ctx.font = `12px ${FONT}`;
      const touchOn = typeof Touch !== 'undefined' && Touch.enabled;
      const lines = touchOn ? [
        '왼쪽 스틱으로 이동 · 위로 밀면 사다리·포탈·대화 · 아래로 밀고 점프 = 하향 점프',
        '공격 3연타 콤보 · 점프를 공중에서 한 번 더 = 2단 점프 · 슬래시·선율·멍! 버튼',
        '전직하면 R·T·Y·U 스킬 버튼이 생겨요 · NPC와 아래 HUD 슬롯은 직접 눌러요',
        '☰ 메뉴: 정보·의뢰·전직·제작·도감·협동·창 닫기 · 화면이 무거우면 이펙트 강도를 낮추세요'
      ] : [
        '← → 이동   Alt/Space/C 점프   공중에서 한 번 더 = 2단 점프   ↓+점프 하향',
        'Z/Ctrl/X 3연타 콤보   A/Shift 파워 슬래시   R·T 직업 스킬   E 기타 선율   Q 은동이 멍!',
        'D 또는 ←←/→→ 회피 대시 (0.3초 무적 + 잔상, 1.4초 쿨)   연속으로 때리면 COMBO 보너스',
        '↑ 대화·모닥불·게시판 (Space는 점프)   F 낚시·채집·경첩   K 제작   I 장비/강화   N 인연',
        'F3 스킬 이펙트 강도 (낮음·보통·높음)   — 화면이 무거우면 F3으로 낮추세요'
      ];
      const ty0 = HUD_Y - 106;
      lines.forEach((ln, i) => {
        ctx.fillStyle = 'rgba(12,18,26,0.55)';
        const w = ctx.measureText(ln).width + 20;
        ctx.fillRect(14, ty0 + i * 24, w, 20);
        ctx.fillStyle = '#f0f8ff';
        ctx.fillText(ln, 24, ty0 + 14 + i * 24);
      });
      ctx.restore();
    }

    // 맵 전환
    if (this.transition) {
      const k = this.transition.t / this.transition.dur;
      const a = clamp(k < 0.5 ? k * 2 : (1 - k) * 2, 0, 1);
      ctx.save();
      ctx.fillStyle = `rgba(6,10,16,${a})`;
      ctx.fillRect(0, 0, GAME_W, GAME_H);
      /* 전환 순간의 따뜻한 금빛 띠 — 장면이 바뀌는 결을 부드럽게 */
      if (a > 0.02) {
        const g = ctx.createLinearGradient(0, 0, 0, GAME_H);
        g.addColorStop(0, 'rgba(255,214,120,0)');
        g.addColorStop(0.5, `rgba(255,206,110,${0.30 * a})`);
        g.addColorStop(1, 'rgba(255,214,120,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, GAME_H * 0.32, GAME_W, GAME_H * 0.36);
      }
      ctx.restore();
    }

    // 사망
    if (this.player.dead) {
      ctx.save();
      ctx.fillStyle = 'rgba(20,0,0,0.35)';
      ctx.fillRect(0, 0, GAME_W, GAME_H);
      ctx.restore();
    }

    /* 2단계 — 컷신 대사창은 모든 화면 요소 위에 그린다 */
    if (typeof Cutscene !== 'undefined') Cutscene.draw(ctx, this);
  },

  drawFishing(ctx, cam) {
    const st = this.fish;
    if (st.state === 'idle') return;
    const p = this.player;
    if (!MAPS[p.mapId].fishing) return;
    const handX = p.x - cam.x + p.facing * 14;
    const handY = p.y - 60;
    const castK = st.state === 'cast' ? clamp(st.t / 0.45, 0, 1) : 1;
    const bx = lerp(handX, st.bobX - cam.x, castK);
    const by = lerp(handY, st.bobY, castK) - Math.sin(castK * Math.PI) * 34;
    const bob = st.state === 'bite' ? Math.sin(this.time * 34) * 2 : Math.sin(this.time * 2.4) * 1.2;

    ctx.save();
    // 낚싯대
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(handX - p.facing * 6, handY + 8);
    ctx.lineTo(handX + p.facing * 24, handY - 40);
    ctx.stroke();
    ctx.strokeStyle = '#b8834a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(handX - p.facing * 2, handY + 2);
    ctx.lineTo(handX + p.facing * 23, handY - 37);
    ctx.stroke();
    // 낚싯줄
    ctx.strokeStyle = 'rgba(240,250,255,0.8)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(handX + p.facing * 24, handY - 40);
    ctx.quadraticCurveTo((handX + bx) / 2, Math.min(handY - 40, by) + 8, bx, by + bob);
    ctx.stroke();

    // 물결
    if (st.state !== 'cast') {
      ctx.globalAlpha = 0.5 + 0.2 * Math.sin(this.time * 5);
      ctx.strokeStyle = '#dffcff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(bx, by + 3, 12 + Math.sin(this.time * 3) * 2, 3.4, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 찌
    pxRect(ctx, bx - 1.6, by - 12 + bob, 3.2, 3.4, '#f4f8ff');
    pxRect(ctx, bx - 3, by - 9 + bob, 6, 8, '#ff5a4a');
    pxRect(ctx, bx - 3, by - 9 + bob, 6, 3, '#ffe06a');
    pxRect(ctx, bx - 1, by - 1 + bob, 2, 2, '#f4f8ff');

    // 입질 표시 + 타이밍 게이지
    if (st.state === 'bite') {
      const gx = clamp(bx - 74, 12, GAME_W - 160);
      const gy = by - 86;
      // ! 말풍선
      ctx.fillStyle = 'rgba(255,246,214,0.96)';
      ctx.fillRect(bx - 12, by - 44, 24, 24);
      ctx.strokeStyle = '#c99a3a';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(bx - 12, by - 44, 24, 24);
      ctx.fillStyle = '#b03a1a';
      ctx.font = `bold 18px ${NUM_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('!', bx, by - 26);
      // 게이지
      ctx.fillStyle = 'rgba(12,20,28,0.86)';
      ctx.fillRect(gx, gy, 148, 16);
      ctx.strokeStyle = 'rgba(226,180,90,0.8)';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(gx + 0.5, gy + 0.5, 147, 15);
      ctx.fillStyle = 'rgba(120,240,160,0.45)';
      ctx.fillRect(gx + 4, gy + 3, 140 * 0.45, 10);
      const k = 1 - clamp(st.biteT / st.biteWindow, 0, 1);
      ctx.fillStyle = k <= 0.45 ? '#fff2b0' : '#ff8a6a';
      ctx.fillRect(gx + 4 + 140 * k - 2, gy + 1, 5, 14);
      ctx.font = `bold 10px ${FONT}`;
      const hint = 'F / 클릭!';
      const hw = ctx.measureText(hint).width + 14;
      ctx.fillStyle = 'rgba(12,20,28,0.9)';
      ctx.fillRect(gx + 74 - hw / 2, gy - 19, hw, 16);
      ctx.strokeStyle = 'rgba(226,180,90,0.7)';
      ctx.lineWidth = 1;
      ctx.strokeRect(gx + 74 - hw / 2 + 0.5, gy - 18.5, hw - 1, 15);
      ctx.fillStyle = '#ffe9b8';
      ctx.fillText(hint, gx + 74, gy - 7);
    }
    ctx.restore();
  },

  drawPetTag(ctx, sx, sy, pet) {
    const lift = Art.petTagLift();
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `bold 10px ${FONT}`;
    const tw = ctx.measureText(pet.name).width;
    ctx.fillStyle = 'rgba(40,24,10,0.5)';
    ctx.fillRect(sx - tw / 2 - 5, sy - 60 - lift, tw + 10, 14);
    ctx.fillStyle = pet.happy > 0 ? '#ffe9a6' : '#ffd9a0';
    ctx.fillText(pet.name, sx, sy - 50 - lift);
    ctx.restore();
  },

  drawNameTag(ctx, sx, sy) {
    const p = this.player;
    const lift = Art.playerTagLift();
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `bold 11px ${FONT}`;
    const name = '유준';
    const tag = p.job ? p.jobName : '';
    const tw = ctx.measureText(name).width;
    ctx.fillStyle = 'rgba(18,26,38,0.55)';
    ctx.fillRect(sx - tw / 2 - 5, sy - 96 - lift, tw + 10, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(name, sx, sy - 84 - lift);
    if (tag) {
      ctx.font = `bold 9px ${FONT}`;
      const jw = ctx.measureText(tag).width + 8;
      ctx.fillStyle = 'rgba(18,26,38,0.6)';
      ctx.fillRect(sx - jw / 2, sy - 111 - lift, jw, 14);
      ctx.fillStyle = p.jobColor;
      ctx.fillText(tag, sx, sy - 100 - lift);
    }
    ctx.restore();
  },

  drawMonsterHp(ctx, m, cam) {
    const sx = m.x - cam.x;
    const w = Math.max(26, m.w);
    const y = m.y - m.h - 12;
    ctx.fillStyle = 'rgba(10,10,10,0.7)';
    ctx.fillRect(sx - w / 2 - 1, y - 1, w + 2, 7);
    ctx.fillStyle = '#3a1010';
    ctx.fillRect(sx - w / 2, y, w, 5);
    ctx.fillStyle = '#ff5a4a';
    ctx.fillRect(sx - w / 2, y, w * clamp(m.hp / m.maxHp, 0, 1), 5);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `9px ${FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(m.name, sx, y - 5);
    ctx.restore();
  },

  /* ============================================================
     v40 — 필드 엘리트 오라 · 상태이상 표시
     ============================================================ */
  /** 황금/보라 오라 — 발밑 타원 광체 + 천천히 도는 빛조각 */
  drawEliteAura(ctx, m, cam) {
    const sx = m.x - cam.x;
    const t = this.time || 0;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.2 + m.id);
    const rx = m.w * 0.72, ry = m.h * 0.3;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(sx, m.y - 6, 2, sx, m.y - 6, rx);
    gr.addColorStop(0, `rgba(255,232,140,${0.34 + pulse * 0.16})`);
    gr.addColorStop(0.55, 'rgba(214,150,255,0.18)');
    gr.addColorStop(1, 'rgba(150,110,255,0)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.ellipse(sx, m.y - 6, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    /* 몸을 감싸는 얇은 보랏빛 테두리 */
    ctx.globalAlpha = 0.35 + pulse * 0.25;
    ctx.strokeStyle = m.state === 'dead' ? '#8a6a12' : '#e8c46a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(sx, m.y - 6, rx * 0.9, ry * 0.86, 0, 0, Math.PI * 2);
    ctx.stroke();
    /* 도는 빛조각 4개 */
    for (let i = 0; i < 4; i++) {
      const a = t * 1.6 + i * (Math.PI / 2) + m.id;
      const dx = Math.cos(a) * rx * 0.82;
      const dy = Math.sin(a) * ry * 0.7;
      ctx.globalAlpha = 0.45 + 0.4 * Math.sin(a * 2);
      ctx.fillStyle = i % 2 ? '#ffe9a6' : '#d8b8ff';
      ctx.fillRect(sx + dx - 1.5, m.y - 6 + dy - 1.5, 3, 3);
    }
    ctx.restore();
  },

  /** 머리 위 상태이상 표시 — 기절 별 · 빙결 결정 · 화상 불꽃 · 출혈 방울 · 방어 붕괴 화살표 */
  drawStatusFx(ctx, m, cam) {
    const st = m.status;
    if (!st) return;
    const list = m.activeStatuses ? m.activeStatuses() : [];
    if (!list.length) return;
    const sx = m.x - cam.x;
    const t = this.time || 0;
    /* 빙결 — 몸을 덮는 푸른 빙운 */
    if (st.freeze > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const a = 0.24 + 0.1 * Math.sin(t * 5);
      const gr = ctx.createRadialGradient(sx, m.y - m.h * 0.45, 3, sx, m.y - m.h * 0.45, m.w * 0.85);
      gr.addColorStop(0, `rgba(190,232,255,${a})`);
      gr.addColorStop(1, 'rgba(120,190,255,0)');
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.ellipse(sx, m.y - m.h * 0.45, m.w * 0.8, m.h * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    /* 머리 위 아이콘 줄 */
    const iy = m.y - m.h - 22;
    const n = list.length;
    const gap = 15;
    const x0 = sx - (n - 1) * gap / 2;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < n; i++) {
      const it = list[i];
      const meta = (typeof STATUS_KINDS !== 'undefined' && STATUS_KINDS[it.kind]) ? STATUS_KINDS[it.kind] : { color: '#fff', dark: '#222' };
      const bx = x0 + i * gap;
      const bob = Math.sin(t * 5 + i * 1.7) * 1.5;
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = 'rgba(10,14,20,0.78)';
      ctx.beginPath();
      ctx.arc(bx, iy + bob, 6.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = meta.color;
      const gy = iy + bob;
      if (it.kind === 'stun') {
        /* 도는 별 — 작은 별 하나 */
        ctx.beginPath();
        for (let k = 0; k < 5; k++) {
          const a1 = -Math.PI / 2 + k * (Math.PI * 2 / 5);
          const a2 = a1 + Math.PI / 5;
          ctx.lineTo(bx + Math.cos(a1) * 4.2, gy + Math.sin(a1) * 4.2);
          ctx.lineTo(bx + Math.cos(a2) * 1.8, gy + Math.sin(a2) * 1.8);
        }
        ctx.closePath();
        ctx.fill();
      } else if (it.kind === 'freeze') {
        ctx.lineWidth = 1.4;
        ctx.strokeStyle = meta.color;
        for (let k = 0; k < 3; k++) {
          const a = k * Math.PI / 3 + 0.5;
          ctx.beginPath();
          ctx.moveTo(bx - Math.cos(a) * 4, gy - Math.sin(a) * 4);
          ctx.lineTo(bx + Math.cos(a) * 4, gy + Math.sin(a) * 4);
          ctx.stroke();
        }
      } else if (it.kind === 'burn') {
        /* 일렁이는 불꽃 */
        const h0 = 5.4 + Math.sin(t * 12 + i) * 1.2;
        ctx.beginPath();
        ctx.moveTo(bx, gy - h0);
        ctx.quadraticCurveTo(bx + 3.6, gy - 0.6, bx, gy + 4.2);
        ctx.quadraticCurveTo(bx - 3.6, gy - 0.6, bx, gy - h0);
        ctx.fill();
      } else if (it.kind === 'bleed') {
        ctx.beginPath();
        ctx.moveTo(bx, gy - 4.6);
        ctx.quadraticCurveTo(bx + 3.6, gy + 1.4, bx, gy + 4.2);
        ctx.quadraticCurveTo(bx - 3.6, gy + 1.4, bx, gy - 4.6);
        ctx.fill();
      } else if (it.kind === 'slow') {
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = meta.color;
        ctx.beginPath();
        ctx.moveTo(bx - 3.4, gy);
        ctx.lineTo(bx + 3.4, gy);
        ctx.moveTo(bx + 1, gy - 2.6);
        ctx.lineTo(bx + 3.4, gy);
        ctx.lineTo(bx + 1, gy + 2.6);
        ctx.stroke();
      } else if (it.kind === 'defdown') {
        /* 방패가 부서지는 모양 — 화살표 두 개 */
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = meta.color;
        for (const ox of [-2.4, 2.4]) {
          ctx.beginPath();
          ctx.moveTo(bx + ox, gy - 3.4);
          ctx.lineTo(bx + ox, gy + 3.4);
          ctx.moveTo(bx + ox - 1.8, gy + 1.4);
          ctx.lineTo(bx + ox, gy + 3.6);
          ctx.lineTo(bx + ox + 1.8, gy + 1.4);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  },

  /* 보스가 공격을 멈춘 순간 — "E 기타 선율" 안내를 보스 위에 띄운다 */
  drawCalmChoice(ctx, m, cam) {
    if (!m || !m.calmReady || m.calmed) return;
    const meta = (typeof Story !== 'undefined') ? Story.bossCalm(m.type) : null;
    const sx = m.x - cam.x;
    const gy = m.y - m.h - 30;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 3.4);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `bold 13px ${FONT}`;
    const label = meta ? meta.guide : '기타 선율(E)로 진정시켜요';
    const tw = ctx.measureText(label).width;
    ctx.globalAlpha = 0.72 + pulse * 0.28;
    ctx.fillStyle = 'rgba(10,14,20,0.82)';
    ctx.fillRect(sx - tw / 2 - 10, gy - 16, tw + 20, 36);
    ctx.strokeStyle = meta ? meta.color : '#ffe06a';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(sx - tw / 2 - 10.5, gy - 16.5, tw + 21, 37);
    ctx.fillStyle = meta ? meta.color : '#ffe06a';
    ctx.fillText(label, sx, gy);
    ctx.font = `10px ${FONT}`;
    ctx.fillStyle = 'rgba(255,240,214,0.7)';
    ctx.fillText('마지막 타격 대신, 연주', sx, gy + 14);
    ctx.restore();
  }
};

window.addEventListener('load', () => Game.init());
