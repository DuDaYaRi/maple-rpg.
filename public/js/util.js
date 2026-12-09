'use strict';

/* ============================================================
   단풍 RPG — 공통 상수 / 유틸 / 사운드 / 입력
   ============================================================ */
const GAME_W = 960;
const GAME_H = 540;
const HUD_H = 66;
const HUD_Y = GAME_H - HUD_H;      // 474
const VIEW_BOTTOM = HUD_Y;

const FONT = '"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif';
const NUM_FONT = '"Trebuchet MS","Malgun Gothic",sans-serif';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const randInt = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const approach = (v, target, step) => (v < target ? Math.min(v + step, target) : Math.max(v - step, target));
const fmt = (n) => String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const rectOverlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
/* 남의 이름·문구를 innerHTML 에 넣을 때 태그가 살아나지 않게 */
const escapeHtml = (s) => String(s === undefined || s === null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/* ---------- 타이틀 (v15: tools/set-title.js 로 한 곳에서 교체) ---------- */
/* 임시 제목 — 사용자 확정 전. 최종 배포 전에 set-title.js 로 한 단어 제목을 넣는다. */
const GAME_TITLE = '여음록';
const GAME_SUBTITLE = '단풍마을의 마지막 소절';
const GAME_TITLE_FULL = `${GAME_TITLE} — ${GAME_SUBTITLE}`;
const GAME_TITLE_LOCKED = true;

/* ---------- 저장 ---------- */
const SAVE_KEY = 'maple-rpg-save-v1';
const SAVE_CODE_PREFIX = 'MAPLE1';

const Save = {
  VERSION: 17,
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object' || !data.level) return null;
      return this.migrate(data);
    } catch (e) { return null; }
  },
  /* 예전 세이브(v1: 장비 없음 / v2: 생활·제작 없음)도 기본값 병합으로 안전하게 불러온다 */
  migrate(data) {
    const out = Object.assign({}, data);
    const fromV = Math.floor(Number(data.v) || 0);
    out.v = this.VERSION;
    if (!out.potions || typeof out.potions !== 'object') out.potions = {};
    out.potions.hp_big = Math.max(0, Math.min(999, Math.floor(Number(out.potions.hp_big) || 0)));
    if (!out.inv || typeof out.inv !== 'object' || Array.isArray(out.inv)) out.inv = {};
    if (!out.equip || typeof out.equip !== 'object' || Array.isArray(out.equip)) {
      out.equip = { weapon: null, hat: null, ring: null, cape: null };
    } else {
      /* v10: 반지·망토 슬롯 추가 — 슬롯에 맞지 않는 값은 비운다 */
      const src = out.equip;
      out.equip = { weapon: null, hat: null, ring: null, cape: null };
      for (const slot of ['weapon', 'hat', 'ring', 'cape']) {
        const id = src[slot];
        if (id && typeof ITEMS !== 'undefined' && ITEMS[id] && ITEMS[id].slot === slot) out.equip[slot] = id;
      }
    }
    /* v3: 재료 / 요리 / 버프 */
    const knownMat = (typeof MATERIALS !== 'undefined') ? MATERIALS : null;
    if (!out.mats || typeof out.mats !== 'object' || Array.isArray(out.mats)) {
      out.mats = {};
    } else {
      const mats = {};
      for (const k of Object.keys(out.mats)) {
        const n = Math.floor(Number(out.mats[k]));
        if (n > 0 && (!knownMat || knownMat[k])) mats[k] = n;
      }
      out.mats = mats;
    }
    const knownFood = (typeof FOODS !== 'undefined') ? FOODS : null;
    if (!out.foods || typeof out.foods !== 'object' || Array.isArray(out.foods)) {
      out.foods = {};
    } else {
      const foods = {};
      for (const k of Object.keys(out.foods)) {
        const n = Math.floor(Number(out.foods[k]));
        if (n > 0 && (!knownFood || knownFood[k])) foods[k] = n;
      }
      out.foods = foods;
    }
    if (!Array.isArray(out.buffs)) out.buffs = [];
    else {
      out.buffs = out.buffs.filter(b => b && typeof b === 'object' && b.kind && isFinite(b.time) && b.time > 0)
        .map(b => Object.assign({}, b, { value: Number(b.value) || 0, time: Number(b.time) || 0 }));
    }
    /* v4: 통합 스토리 진행 상태 (v1~v3 세이브는 기본값으로 병합) */
    if (typeof normalizeStory === 'function') out.story = normalizeStory(out.story, fromV);
    /* v5: 직업 / 장비 강화 / 수집 도감 (v1~v4 세이브는 기본값으로 병합) */
    if (typeof JOBS !== 'undefined') out.job = (out.job && JOBS[out.job]) ? out.job : null;
    else out.job = out.job || null;
    if (!out.enh || typeof out.enh !== 'object' || Array.isArray(out.enh)) {
      out.enh = {};
    } else {
      const enh = {};
      for (const k of Object.keys(out.enh)) {
        const n = Math.floor(Number(out.enh[k]));
        if (n > 0) enh[k] = Math.min(7, n);
      }
      out.enh = enh;
    }
    if (typeof normalizeDex === 'function') out.codex = normalizeDex(out.codex);
    /* v6: 서브 퀘스트 / 5장 진행 기본값 병합 */
    if (typeof normalizeQuestState === 'function') out.quests = normalizeQuestState(out.quests);
    /* v7: 마을 업그레이드·은동이 꾸미기·강화 보조 주문서 */
    out.town = typeof normalizeTown === 'function' ? normalizeTown(out.town) : { lv: 1 };
    out.petCos = typeof normalizePetCos === 'function' ? normalizePetCos(out.petCos) : { owned: [], equip: { head: null, face: null, neck: null } };
    out.enhBoost = Math.max(0, Math.min(999, Math.floor(Number(out.enhBoost) || 0)));
    /* BGM 개별 온/오프 (v1~v5 세이브는 기본값 false로 병합) */
    out.bgmMuted = !!data.bgmMuted;
    /* v8: 직업 제한 무기 정리 — 알 수 없는 인벤토리 키와 직업에 맞지 않는 장착 무기 제거 */
    if (typeof ITEMS !== 'undefined') {
      const inv = {};
      for (const k of Object.keys(out.inv)) {
        const n = Math.floor(Number(out.inv[k]));
        if (ITEMS[k] && n > 0) inv[k] = n;
      }
      out.inv = inv;
      const weapon = out.equip.weapon && ITEMS[out.equip.weapon];
      if (!weapon || weapon.slot !== 'weapon' || (weapon.job && weapon.job !== out.job) ||
          (!out.job && weapon.kind !== 'sword')) out.equip.weapon = null;
    }
    /* v16: 2단계(5~8장) — normalizeStory가 옛 5장(해안) 완료를 새 5장으로,
       옛 6·7장 완료를 새 7장으로 이어받고 8장 반전은 열지 않는다 (스포일러 방지) */
    if (typeof normalizeStory === 'function') out.story = normalizeStory(out.story, fromV);
    /* v17: 3단계(9~12장) — normalizeStory가 8장 완료 세이브에 9장을 열고,
       9~12장 진행·엔딩·칭호·자유 플레이를 기본값으로 병합한다 */
    if (typeof normalizeStory === 'function') out.story = normalizeStory(out.story, fromV);
    /* v9: 제6장 · 컷신 · 표정 · 칭호 기본값 병합 (5장 완료 세이브는 모닥불에서 6장이 열린다) */
    if (typeof normalizeStory === 'function') out.story = normalizeStory(out.story, fromV);
    /* v10: 2차 전직(job2) — 1차 직업과 짝이 맞을 때만 유지 */
    if (typeof JOBS2 !== 'undefined') {
      out.job2 = (out.job2 && JOBS2[out.job2] && JOBS2[out.job2].base === out.job) ? out.job2 : null;
    } else out.job2 = out.job2 || null;
    /* v11: 3차 전직(job3) — 2차 직업과 짝이 맞을 때만 유지 */
    if (typeof JOBS3 !== 'undefined') {
      out.job3 = (out.job3 && JOBS3[out.job3] && out.job2 && JOBS3[out.job3].base === out.job2) ? out.job3 : null;
    } else out.job3 = out.job3 || null;
    /* v12: 텃밭 씨앗 · 집(가구 배치·텃밭 성장·트로피) — v1~v11 은 빈 집으로 병합 */
    const knownSeed = (typeof SEEDS !== 'undefined') ? SEEDS : null;
    if (!out.seeds || typeof out.seeds !== 'object' || Array.isArray(out.seeds)) {
      out.seeds = {};
    } else {
      const seeds = {};
      for (const k of Object.keys(out.seeds)) {
        const n = Math.floor(Number(out.seeds[k]));
        if (n > 0 && (!knownSeed || knownSeed[k])) seeds[k] = n;
      }
      out.seeds = seeds;
    }
    out.home = typeof normalizeHome === 'function'
      ? normalizeHome(out.home)
      : (out.home && typeof out.home === 'object' ? out.home : { furn: {}, owned: [], garden: [], seen: [] });
    /* v13: 확장 맵 현지 NPC 대화 기록 — v1~v12 세이브는 빈 기록으로 병합 */
    out.region = typeof normalizeRegion === 'function'
      ? normalizeRegion(out.region)
      : (out.region && typeof out.region === 'object' && !Array.isArray(out.region) ? out.region : { seen: {}, talk: {} });
    /* v14: 자유 스탯(AP) 폐지 — 찍어 둔 힘·민첩·HP·AP는 '이전 수련 기록'으로만 환산하고 삭제 */
    if (typeof normalizeLegacy === 'function') {
      const legacySrc = (out.legacy && Number(out.legacy.points) > 0)
        ? out.legacy
        : (typeof legacyFromSave === 'function' ? legacyFromSave(out) : null);
      out.legacy = normalizeLegacy(legacySrc);
    } else if (!out.legacy || typeof out.legacy !== 'object') {
      out.legacy = { points: 0, atk: 0, hp: 0 };
    }
    delete out.str;
    delete out.dex;
    delete out.ap;
    delete out.hpBonus;
    return out;
  },

  /* ---------- 세이브 코드 (PC ↔ 모바일 이어하기) ---------- */
  /** 짧은 체크섬 — 잘린 코드·붙여넣기 사고를 알아챈다 */
  checksum(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = (((h * 33) ^ str.charCodeAt(i)) >>> 0);
    return h.toString(36);
  },
  /** 세이브 객체 → 코드 문자열 (MAPLE1.<base64>.<체크섬>) */
  encode(data) {
    try {
      const json = JSON.stringify(data);
      const bytes = new TextEncoder().encode(json);
      let bin = '';
      for (let i = 0; i < bytes.length; i += 4096) {
        bin += String.fromCharCode.apply(null, Array.prototype.slice.call(bytes.subarray(i, i + 4096)));
      }
      const b64 = btoa(bin);
      return SAVE_CODE_PREFIX + '.' + b64 + '.' + this.checksum(b64);
    } catch (e) { return ''; }
  },
  /** 코드 문자열 → { ok, data, player, summary } 또는 { ok:false, error } */
  decode(code) {
    if (typeof code !== 'string' || !code.trim()) return { ok: false, error: '코드가 비어 있습니다' };
    const raw = code.trim().replace(/\s+/g, '');
    const parts = raw.split('.');
    if (parts.length !== 3 || parts[0] !== SAVE_CODE_PREFIX) {
      return { ok: false, error: `${GAME_TITLE} 세이브 코드가 아닙니다` };
    }
    if (this.checksum(parts[1]) !== parts[2].toLowerCase()) {
      return { ok: false, error: '코드가 손상되었습니다 — 처음부터 끝까지 다시 복사해 주세요' };
    }
    let data = null;
    try {
      const bin = atob(parts[1]);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      data = JSON.parse(new TextDecoder().decode(bytes));
    } catch (e) {
      return { ok: false, error: '세이브 코드를 읽을 수 없습니다' };
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, error: '세이브 데이터가 올바르지 않습니다' };
    const level = Number(data.level);
    if (!isFinite(level) || level < 1 || level > 999) return { ok: false, error: '레벨 정보가 올바르지 않습니다' };
    if (data.exp !== undefined && !isFinite(Number(data.exp))) return { ok: false, error: '경험치 정보가 올바르지 않습니다' };
    let migrated;
    try {
      migrated = this.migrate(Object.assign({}, data));
    } catch (e) {
      return { ok: false, error: '세이브를 변환하지 못했습니다' };
    }
    let player = null;
    try {
      if (typeof Player === 'function') player = new Player(migrated);
    } catch (e) {
      return { ok: false, error: '세이브를 불러오지 못했습니다' };
    }
    const mapMeta = (typeof MAPS !== 'undefined' && MAPS[migrated.mapId]) ? MAPS[migrated.mapId] : null;
    return {
      ok: true, data: migrated, player,
      summary: {
        level: migrated.level,
        job: player ? player.jobName : '',
        map: mapMeta ? mapMeta.name : '단풍마을',
        meso: Number(migrated.meso) || 0
      }
    };
  },
  write(data) {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { /* private mode */ }
  },
  clear() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
  }
};

/* ---------- 사운드 (Web Audio 8-bit) ---------- */
const Sound = {
  ctx: null,
  master: null,
  muted: false,
  ready: false,

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
      this.ready = true;
    } catch (e) { this.ready = false; }
  },

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  tone(opt) {
    if (!this.ready || this.muted) return;
    const c = this.ctx;
    const t0 = c.currentTime + (opt.delay || 0);
    const dur = opt.dur || 0.12;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = opt.type || 'square';
    const f0 = opt.f0 || 440;
    const f1 = opt.f1 === undefined ? f0 : opt.f1;
    osc.frequency.setValueAtTime(f0, t0);
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
    const vol = (opt.vol === undefined ? 0.5 : opt.vol);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  },

  noise(opt) {
    if (!this.ready || this.muted) return;
    const c = this.ctx;
    const dur = opt.dur || 0.08;
    const t0 = c.currentTime + (opt.delay || 0);
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = opt.freq || 1200;
    flt.Q.value = 0.9;
    const g = c.createGain();
    g.gain.value = opt.vol === undefined ? 0.35 : opt.vol;
    src.connect(flt); flt.connect(g); g.connect(this.master);
    src.start(t0);
  },

  play(name) {
    if (!this.ready || this.muted) return;
    switch (name) {
      case 'jump':
        this.tone({ type: 'square', f0: 300, f1: 620, dur: 0.09, vol: 0.25 });
        break;
      case 'jump2':
        this.tone({ type: 'triangle', f0: 480, f1: 940, dur: 0.13, vol: 0.26 });
        this.tone({ type: 'sine', f0: 720, f1: 1240, dur: 0.11, vol: 0.16, delay: 0.02 });
        this.noise({ dur: 0.07, vol: 0.12, freq: 2600 });
        break;
      case 'land':
        this.noise({ dur: 0.05, vol: 0.12, freq: 500 });
        break;
      case 'swing':
        this.noise({ dur: 0.09, vol: 0.2, freq: 2400 });
        this.tone({ type: 'square', f0: 700, f1: 380, dur: 0.07, vol: 0.1 });
        break;
      case 'hit':
        this.noise({ dur: 0.11, vol: 0.4, freq: 900 });
        this.tone({ type: 'square', f0: 220, f1: 110, dur: 0.09, vol: 0.24 });
        break;
      case 'hit3':
        this.noise({ dur: 0.16, vol: 0.45, freq: 700 });
        this.tone({ type: 'square', f0: 300, f1: 90, dur: 0.16, vol: 0.3 });
        this.tone({ type: 'sawtooth', f0: 160, f1: 60, dur: 0.2, vol: 0.2 });
        break;
      case 'crit':
        this.noise({ dur: 0.2, vol: 0.5, freq: 620 });
        this.tone({ type: 'square', f0: 430, f1: 110, dur: 0.18, vol: 0.3 });
        this.tone({ type: 'triangle', f0: 1320, f1: 660, dur: 0.16, vol: 0.18, delay: 0.02 });
        this.tone({ type: 'sine', f0: 1760, dur: 0.1, vol: 0.12, delay: 0.06 });
        break;
      case 'combo3':
        this.tone({ type: 'square', f0: 520, f1: 300, dur: 0.07, vol: 0.2 });
        this.tone({ type: 'square', f0: 780, f1: 420, dur: 0.1, vol: 0.24, delay: 0.045 });
        this.noise({ dur: 0.18, vol: 0.32, freq: 1500, delay: 0.05 });
        break;
      case 'skill':
        this.tone({ type: 'sawtooth', f0: 900, f1: 180, dur: 0.26, vol: 0.22 });
        this.noise({ dur: 0.22, vol: 0.3, freq: 1800 });
        break;
      case 'hurt':
        this.tone({ type: 'sawtooth', f0: 200, f1: 80, dur: 0.18, vol: 0.3 });
        break;
      case 'coin':
        this.tone({ type: 'square', f0: 1050, dur: 0.05, vol: 0.18 });
        this.tone({ type: 'square', f0: 1560, dur: 0.09, vol: 0.16, delay: 0.05 });
        break;
      case 'potion':
        this.tone({ type: 'sine', f0: 520, f1: 900, dur: 0.14, vol: 0.3 });
        this.tone({ type: 'sine', f0: 780, f1: 1180, dur: 0.12, vol: 0.2, delay: 0.1 });
        break;
      case 'levelup':
        [523, 659, 784, 1046].forEach((f, i) =>
          this.tone({ type: 'square', f0: f, dur: 0.16, vol: 0.22, delay: i * 0.09 }));
        break;
      case 'portal':
        this.tone({ type: 'sine', f0: 300, f1: 1200, dur: 0.35, vol: 0.25 });
        this.tone({ type: 'triangle', f0: 450, f1: 1500, dur: 0.4, vol: 0.15, delay: 0.05 });
        break;
      case 'buy':
        this.tone({ type: 'square', f0: 880, dur: 0.06, vol: 0.2 });
        this.tone({ type: 'square', f0: 1320, dur: 0.1, vol: 0.18, delay: 0.06 });
        break;
      case 'heal':
        [660, 880, 1100].forEach((f, i) =>
          this.tone({ type: 'sine', f0: f, dur: 0.2, vol: 0.18, delay: i * 0.07 }));
        break;
      case 'select':
        this.tone({ type: 'square', f0: 720, dur: 0.05, vol: 0.14 });
        break;
      case 'deny':
        this.tone({ type: 'square', f0: 190, f1: 140, dur: 0.14, vol: 0.2 });
        break;
      case 'die':
        this.tone({ type: 'sawtooth', f0: 400, f1: 60, dur: 0.7, vol: 0.28 });
        break;
      case 'exp':
        this.tone({ type: 'square', f0: 1240, dur: 0.04, vol: 0.8 });
        break;
      case 'equip':
        this.tone({ type: 'square', f0: 620, dur: 0.05, vol: 0.2 });
        this.tone({ type: 'square', f0: 930, dur: 0.07, vol: 0.2, delay: 0.05 });
        this.tone({ type: 'sine', f0: 1320, dur: 0.1, vol: 0.16, delay: 0.1 });
        break;
      case 'quake':
        this.noise({ dur: 0.32, vol: 0.5, freq: 240 });
        this.tone({ type: 'sawtooth', f0: 120, f1: 40, dur: 0.34, vol: 0.3 });
        break;
      case 'cast':
        this.noise({ dur: 0.22, vol: 0.26, freq: 1500 });
        this.tone({ type: 'sine', f0: 520, f1: 260, dur: 0.18, vol: 0.16 });
        break;
      case 'splash':
        this.noise({ dur: 0.2, vol: 0.3, freq: 900 });
        this.tone({ type: 'sine', f0: 700, f1: 1400, dur: 0.12, vol: 0.14 });
        break;
      case 'bite':
        this.noise({ dur: 0.12, vol: 0.34, freq: 700 });
        this.tone({ type: 'square', f0: 880, dur: 0.07, vol: 0.22 });
        this.tone({ type: 'square', f0: 1180, dur: 0.09, vol: 0.2, delay: 0.08 });
        break;
      case 'catch':
        [660, 880, 1320].forEach((f, i) =>
          this.tone({ type: 'square', f0: f, dur: 0.14, vol: 0.24, delay: i * 0.08 }));
        this.noise({ dur: 0.18, vol: 0.2, freq: 1800, delay: 0.02 });
        break;
      case 'miss':
        this.tone({ type: 'triangle', f0: 300, f1: 170, dur: 0.24, vol: 0.22 });
        break;
      case 'gather':
        this.noise({ dur: 0.1, vol: 0.18, freq: 2200 });
        this.tone({ type: 'sine', f0: 620, f1: 980, dur: 0.13, vol: 0.22 });
        this.tone({ type: 'sine', f0: 990, f1: 1240, dur: 0.1, vol: 0.14, delay: 0.1 });
        break;
      case 'craft':
        this.noise({ dur: 0.09, vol: 0.28, freq: 520 });
        this.noise({ dur: 0.09, vol: 0.24, freq: 520, delay: 0.14 });
        [523, 784, 1046].forEach((f, i) =>
          this.tone({ type: 'square', f0: f, dur: 0.13, vol: 0.2, delay: 0.3 + i * 0.08 }));
        break;
      case 'eat':
        this.noise({ dur: 0.07, vol: 0.16, freq: 420 });
        this.tone({ type: 'sine', f0: 480, f1: 760, dur: 0.16, vol: 0.22, delay: 0.06 });
        break;
      case 'bosswarn':
        this.tone({ type: 'sawtooth', f0: 180, f1: 240, dur: 0.18, vol: 0.2 });
        this.tone({ type: 'sawtooth', f0: 140, f1: 200, dur: 0.18, vol: 0.18, delay: 0.2 });
        break;
      case 'bossjump':
        this.tone({ type: 'triangle', f0: 160, f1: 520, dur: 0.22, vol: 0.24 });
        break;
      case 'bosscast':
        this.tone({ type: 'triangle', f0: 420, f1: 880, dur: 0.26, vol: 0.18 });
        this.tone({ type: 'sine', f0: 660, f1: 1320, dur: 0.26, vol: 0.14, delay: 0.06 });
        break;
      case 'bossdie':
        this.noise({ dur: 0.9, vol: 0.5, freq: 400 });
        [392, 523, 659, 784, 1046].forEach((f, i) =>
          this.tone({ type: 'square', f0: f, dur: 0.28, vol: 0.24, delay: i * 0.13 }));
        break;
      /* ---------- 4단계: 은동이 · 기타 선율 · 모닥불 ---------- */
      case 'bark':
        // "멍!" — 짧게 치솟았다 떨어지는 강아지 울음 + 입김 노이즈
        this.tone({ type: 'square', f0: 760, f1: 300, dur: 0.11, vol: 0.3 });
        this.tone({ type: 'triangle', f0: 480, f1: 190, dur: 0.16, vol: 0.22, delay: 0.03 });
        this.noise({ dur: 0.09, vol: 0.2, freq: 780, delay: 0.01 });
        break;
      case 'barkhit':
        this.noise({ dur: 0.2, vol: 0.26, freq: 1200 });
        this.tone({ type: 'sine', f0: 620, f1: 240, dur: 0.18, vol: 0.14 });
        break;
      case 'guitar': {
        // 따뜻한 기타 스트럼 (G 메이저 → D) — triangle + 배음으로 어쿠스틱 느낌
        const chords = [[196.0, 246.94, 293.66, 392.0], [146.83, 220.0, 293.66, 369.99]];
        chords.forEach((chord, c) => {
          chord.forEach((f, i) => {
            const d = c * 0.42 + i * 0.045;
            this.tone({ type: 'triangle', f0: f, dur: 0.62, vol: 0.2, delay: d });
            this.tone({ type: 'sine', f0: f * 2, dur: 0.34, vol: 0.06, delay: d });
            this.tone({ type: 'sine', f0: f * 3, dur: 0.2, vol: 0.03, delay: d });
          });
        });
        this.noise({ dur: 0.06, vol: 0.05, freq: 3200 });
        break;
      }
      case 'guitar2': {
        // 각성한 선율 — C · G · Am · F 아르페지오
        const seq = [
          [261.63, 329.63, 392.0, 523.25],
          [196.0, 246.94, 293.66, 392.0],
          [220.0, 261.63, 329.63, 440.0],
          [174.61, 220.0, 261.63, 349.23]
        ];
        seq.forEach((chord, c) => {
          chord.forEach((f, i) => {
            const d = c * 0.26 + i * 0.045;
            this.tone({ type: 'triangle', f0: f, dur: 0.6, vol: 0.18, delay: d });
            this.tone({ type: 'sine', f0: f * 2, dur: 0.3, vol: 0.06, delay: d });
          });
        });
        break;
      }
      case 'guitar3': {
        // 남은 악보의 선율 — 제6장 완성 보상 (C · G · Am · F · Em · Dm · G · C)
        const seq = [
          [261.63, 329.63, 392.0, 523.25],
          [196.0, 246.94, 293.66, 392.0],
          [220.0, 261.63, 329.63, 440.0],
          [174.61, 220.0, 261.63, 349.23],
          [164.81, 196.0, 246.94, 329.63],
          [146.83, 174.61, 220.0, 293.66],
          [196.0, 246.94, 293.66, 392.0],
          [261.63, 329.63, 392.0, 523.25]
        ];
        seq.forEach((chord, c) => {
          chord.forEach((f, i) => {
            const d = c * 0.20 + i * 0.04;
            this.tone({ type: 'triangle', f0: f, dur: 0.55, vol: 0.17, delay: d });
            this.tone({ type: 'sine', f0: f * 2, dur: 0.28, vol: 0.055, delay: d });
          });
        });
        this.noise({ dur: 0.4, vol: 0.05, freq: 3000, delay: 1.1 });
        break;
      }
      case 'tick':
        // 컷신 타자기 — 아주 작은 종이 울림
        this.tone({ type: 'sine', f0: 1180, f1: 980, dur: 0.025, vol: 0.035 });
        break;
      case 'campfire':
        // 장작 타는 소리 + 따뜻한 화음
        this.noise({ dur: 0.22, vol: 0.14, freq: 420 });
        this.noise({ dur: 0.1, vol: 0.1, freq: 1500, delay: 0.16 });
        [261.63, 392.0].forEach((f, i) =>
          this.tone({ type: 'sine', f0: f, dur: 0.5, vol: 0.12, delay: i * 0.06 }));
        break;
      case 'story':
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
          this.tone({ type: 'triangle', f0: f, dur: 0.42, vol: 0.16, delay: i * 0.11 }));
        break;
      case 'piece':
        [880, 1174.66, 1567.98].forEach((f, i) =>
          this.tone({ type: 'sine', f0: f, dur: 0.26, vol: 0.16, delay: i * 0.07 }));
        break;
      /* ---------- 5단계: 전직 · 강화 · 도감 · 별빛 고원 ---------- */
      case 'job':
        [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
          this.tone({ type: 'triangle', f0: f, dur: 0.42, vol: 0.2, delay: i * 0.1 }));
        this.noise({ dur: 0.4, vol: 0.12, freq: 3000, delay: 0.1 });
        break;
      case 'enhance':
        this.noise({ dur: 0.1, vol: 0.3, freq: 700 });
        this.noise({ dur: 0.08, vol: 0.24, freq: 1400, delay: 0.12 });
        [784, 1046.5, 1318.5].forEach((f, i) =>
          this.tone({ type: 'square', f0: f, dur: 0.16, vol: 0.18, delay: 0.24 + i * 0.07 }));
        break;
      case 'enhfail':
        this.noise({ dur: 0.22, vol: 0.26, freq: 520 });
        this.tone({ type: 'triangle', f0: 300, f1: 150, dur: 0.26, vol: 0.18 });
        break;
      case 'dex':
        [659.25, 880, 1174.66].forEach((f, i) =>
          this.tone({ type: 'sine', f0: f, dur: 0.22, vol: 0.15, delay: i * 0.06 }));
        break;
      case 'dexnew':
        [880, 1108.73, 1318.5, 1760].forEach((f, i) =>
          this.tone({ type: 'triangle', f0: f, dur: 0.3, vol: 0.17, delay: i * 0.08 }));
        break;
      case 'arrow':
        this.noise({ dur: 0.06, vol: 0.16, freq: 2600 });
        this.tone({ type: 'square', f0: 1200, f1: 700, dur: 0.06, vol: 0.1 });
        break;
      case 'bow':
        this.tone({ type: 'triangle', f0: 220, f1: 620, dur: 0.1, vol: 0.18 });
        this.noise({ dur: 0.08, vol: 0.14, freq: 2100 });
        break;
      case 'teleport':
        this.tone({ type: 'sine', f0: 1200, f1: 320, dur: 0.22, vol: 0.2 });
        this.tone({ type: 'triangle', f0: 640, f1: 1480, dur: 0.18, vol: 0.12, delay: 0.05 });
        break;
      case 'magic':
        this.tone({ type: 'sawtooth', f0: 260, f1: 900, dur: 0.26, vol: 0.16 });
        this.tone({ type: 'sine', f0: 720, f1: 220, dur: 0.34, vol: 0.18, delay: 0.12 });
        this.noise({ dur: 0.3, vol: 0.2, freq: 1300, delay: 0.14 });
        break;
      case 'dash':
        this.noise({ dur: 0.18, vol: 0.26, freq: 1600 });
        this.tone({ type: 'sawtooth', f0: 520, f1: 180, dur: 0.16, vol: 0.14 });
        break;
      case 'dodge':
        /* 회피 대시 — 짧게 스치는 바람 + 위로 빠지는 몸놀림 */
        this.noise({ dur: 0.14, vol: 0.14, freq: 2800 });
        this.tone({ type: 'sine', f0: 300, f1: 900, dur: 0.13, vol: 0.09 });
        break;
      case 'combo': {
        /* 콤보 단계 강조 — 맑은 두 음이 빠르게 올라간다 */
        const up = [880, 1174.66];
        up.forEach((f, i) => this.tone({ type: 'triangle', f0: f, f1: f * 1.5, dur: 0.16, vol: 0.14 - i * 0.03, delay: i * 0.07 }));
        break;
      }
      case 'starhit':
        this.noise({ dur: 0.12, vol: 0.24, freq: 1900 });
        this.tone({ type: 'sine', f0: 1320, f1: 660, dur: 0.14, vol: 0.16 });
        break;
      case 'boss2warn':
        this.tone({ type: 'sawtooth', f0: 220, f1: 300, dur: 0.2, vol: 0.18 });
        this.tone({ type: 'sine', f0: 880, dur: 0.12, vol: 0.1, delay: 0.14 });
        break;
      case 'boss3warn':
        this.tone({ type: 'triangle', f0: 164.81, f1: 123.47, dur: 0.34, vol: 0.18 });
        this.tone({ type: 'sine', f0: 493.88, f1: 369.99, dur: 0.42, vol: 0.1, delay: 0.08 });
        break;
      case 'boss3cast':
        this.tone({ type: 'sine', f0: 392, f1: 783.99, dur: 0.28, vol: 0.16 });
        this.tone({ type: 'triangle', f0: 587.33, f1: 440, dur: 0.34, vol: 0.12, delay: 0.09 });
        break;
      case 'boss2cast':
        this.tone({ type: 'triangle', f0: 520, f1: 1040, dur: 0.3, vol: 0.16 });
        this.tone({ type: 'sine', f0: 1040, f1: 1560, dur: 0.26, vol: 0.1, delay: 0.08 });
        break;
      case 'boss2die':
        this.noise({ dur: 1.0, vol: 0.42, freq: 520 });
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
          this.tone({ type: 'triangle', f0: f, dur: 0.5, vol: 0.2, delay: i * 0.14 }));
        break;
      case 'ending': {
        const seq = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
        seq.forEach((f, i) => {
          this.tone({ type: 'triangle', f0: f, dur: 0.8, vol: 0.18, delay: i * 0.16 });
          this.tone({ type: 'sine', f0: f / 2, dur: 1.0, vol: 0.09, delay: i * 0.16 });
        });
        this.noise({ dur: 0.5, vol: 0.1, freq: 2600, delay: 1.1 });
        break;
      }
      /* ---------- 4장: 덕팔 장구 · 주민 박수 (Web Audio 합성) ---------- */
      case 'janggu': {
        /* 둥— 둥— : 낮게 울리는 북통 + 가죽 손잡이 */
        [0, 0.34].forEach((d) => {
          this.tone({ type: 'triangle', f0: 128, f1: 58, dur: 0.3, vol: 0.26, delay: d });
          this.noise({ dur: 0.08, vol: 0.16, freq: 300, delay: d });
        });
        this.tone({ type: 'sine', f0: 196, f1: 120, dur: 0.22, vol: 0.12, delay: 0.62 });
        break;
      }
      case 'applause': {
        /* 손뼉 하나 둘 셋 — 대역 여과 노이즈를 엇갈리게 쌓아 박수 소리 */
        const claps = [0, 0.22, 0.31, 0.45, 0.62, 0.71, 0.86, 1.04];
        claps.forEach((d, i) => {
          this.noise({ dur: 0.055, vol: 0.16 + (i % 3) * 0.03, freq: 1500 + (i % 4) * 260, delay: d });
        });
        this.noise({ dur: 0.42, vol: 0.1, freq: 2100, delay: 0.2 });
        this.tone({ type: 'triangle', f0: 523.25, dur: 0.3, vol: 0.07, delay: 0.3 });
        break;
      }
      /* ---------- 3-1단계: 2차 전직 스킬 · 세이브 공유 ---------- */
      case 'holy': {
        /* 성스러운 종소리 → 내리치는 검 */
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
          this.tone({ type: 'sine', f0: f, dur: 0.9, vol: 0.16, delay: i * 0.05 }));
        this.tone({ type: 'square', f0: 260, f1: 90, dur: 0.5, vol: 0.2, delay: 0.18 });
        this.noise({ dur: 0.5, vol: 0.3, freq: 700, delay: 0.2 });
        this.tone({ type: 'triangle', f0: 1568, dur: 0.6, vol: 0.1, delay: 0.34 });
        break;
      }
      case 'rain': {
        /* 화살비 — 위에서 흩날리는 촉 */
        for (let i = 0; i < 8; i++) {
          this.tone({ type: 'triangle', f0: 1400 - i * 90, f1: 620, dur: 0.1, vol: 0.1, delay: i * 0.07 });
          this.noise({ dur: 0.07, vol: 0.13, freq: 2600 - i * 110, delay: i * 0.07 + 0.02 });
        }
        this.tone({ type: 'square', f0: 320, f1: 160, dur: 0.4, vol: 0.16, delay: 0.1 });
        break;
      }
      case 'meteor': {
        /* 낙하하는 유성 — 내려오는 휘파람 + 폭발 */
        this.tone({ type: 'sawtooth', f0: 1500, f1: 220, dur: 0.5, vol: 0.16 });
        this.noise({ dur: 0.5, vol: 0.16, freq: 3200 });
        this.tone({ type: 'square', f0: 180, f1: 60, dur: 0.55, vol: 0.26, delay: 0.36 });
        this.noise({ dur: 0.7, vol: 0.42, freq: 520, delay: 0.36 });
        [1046.5, 783.99, 523.25].forEach((f, i) =>
          this.tone({ type: 'sine', f0: f, dur: 0.7, vol: 0.1, delay: 0.4 + i * 0.05 }));
        break;
      }
      /* ---------- 3차: 시간의 수호자 크로노스 · 선율 공명 ---------- */
      case 'chronowarn': {
        /* 멈춘 초침 — 낮은 종소리 두 번 + 느려지는 기계음 */
        [196, 196].forEach((f, i) => {
          this.tone({ type: 'sine', f0: f, dur: 1.1, vol: 0.18, delay: i * 0.42 });
          this.tone({ type: 'sine', f0: f * 2, dur: 0.5, vol: 0.07, delay: i * 0.42 });
        });
        this.tone({ type: 'triangle', f0: 440, f1: 110, dur: 0.9, vol: 0.12, delay: 0.12 });
        break;
      }
      case 'chronoscast': {
        /* 톱니가 맞물리는 소리 — 짧은 금속 클릭 연속 + 상승음 */
        for (let i = 0; i < 4; i++) {
          this.noise({ dur: 0.05, vol: 0.16, freq: 1600 + i * 220, delay: i * 0.06 });
          this.tone({ type: 'square', f0: 620 + i * 90, dur: 0.05, vol: 0.08, delay: i * 0.06 });
        }
        this.tone({ type: 'triangle', f0: 392, f1: 784, dur: 0.22, vol: 0.12, delay: 0.24 });
        break;
      }
      case 'resonance': {
        /* 선율이 시간에 닿는 순간 — 맑은 종의 화음 + 긴 여운 */
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          this.tone({ type: 'sine', f0: f, dur: 1.5, vol: 0.15, delay: i * 0.05 });
          this.tone({ type: 'triangle', f0: f * 2, dur: 0.7, vol: 0.05, delay: i * 0.05 });
        });
        this.noise({ dur: 0.5, vol: 0.1, freq: 2600, delay: 0.1 });
        break;
      }
      case 'save':
        this.tone({ type: 'sine', f0: 880, dur: 0.1, vol: 0.16 });
        this.tone({ type: 'sine', f0: 1320, dur: 0.14, vol: 0.13, delay: 0.07 });
        break;
      case 'load':
        [659.25, 987.77, 1318.5].forEach((f, i) =>
          this.tone({ type: 'triangle', f0: f, dur: 0.2, vol: 0.15, delay: i * 0.07 }));
        break;
    }
  }
};

/* ---------- 입력 ---------- */
const KEYMAP = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  AltLeft: 'jump', AltRight: 'jump', Space: 'jump', KeyC: 'jump',
  KeyZ: 'attack', ControlLeft: 'attack', ControlRight: 'attack', KeyX: 'attack',
  KeyA: 'skill', ShiftLeft: 'skill', ShiftRight: 'skill',
  /* v40 — 회피 대시. 기존 키(Z/X/Ctrl 공격 · A/Shift 스킬 · R/T/Y/U 직업 · Q/E · F · K · I …)와
     겹치지 않는 D 를 쓰고, ←/← · →/→ 더블탭도 같은 동작에 묶는다. */
  KeyD: 'dodge',
  Digit1: 'hp', Digit2: 'mp', Digit3: 'food',
  KeyI: 'stats', KeyK: 'craft', KeyL: 'quest', KeyF: 'interact', Escape: 'close',
  KeyQ: 'bark', KeyE: 'melody',
  KeyR: 'js1', KeyT: 'js2', KeyY: 'js3', KeyU: 'js4', KeyB: 'dex', KeyJ: 'job',
  KeyH: 'home',
  KeyM: 'multi', KeyN: 'bonds', Enter: 'chat', NumpadEnter: 'chat',
  /* v45 — 스킬 이펙트 강도 순환 (낮음 → 보통 → 높음) */
  F3: 'fxlevel',
  Numpad1: 'hp', Numpad2: 'mp', Numpad3: 'food'
};

const Input = {
  down: new Set(),
  justDown: new Set(),
  /* v40 — 더블탭(←← / →→) 회피 대시 인식용 */
  dblTap: new Set(),
  lastTap: { left: 0, right: 0 },
  DBL_MS: 270,
  /** 입력창(세이브 코드 등)에 타이핑할 때는 게임 키를 가로채지 않는다 */
  isTextTarget(el) {
    if (!el || !el.tagName) return false;
    const tag = String(el.tagName).toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!el.isContentEditable;
  },
  /** 게임 동작 누름 — 키보드와 터치(touch.js)가 같은 길을 쓴다 */
  press(act) {
    if (!act) return;
    if (!this.down.has(act)) {
      this.justDown.add(act);
      /* 같은 방향키를 짧은 간격에 두 번 — 더블탭 회피 */
      if (act === 'left' || act === 'right') {
        const now = Date.now();
        if (this.lastTap[act] && now - this.lastTap[act] <= this.DBL_MS) this.dblTap.add(act);
        this.lastTap[act] = now;
      }
    }
    this.down.add(act);
  },
  release(act) { if (act) this.down.delete(act); },
  /** 사용자 제스처 — 효과음·BGM(AudioContext)을 열고, 새 게임이면 프롤로그를 시작한다 */
  gesture() {
    Sound.init(); Sound.resume();
    if (typeof BGM !== 'undefined') BGM.unlock();
    if (typeof Game !== 'undefined' && Game.tryPrologue) Game.tryPrologue();
  },
  init() {
    window.addEventListener('keydown', (e) => {
      if (this.isTextTarget(e.target)) return;
      const act = KEYMAP[e.code];
      if (act) {
        if (['left', 'right', 'up', 'down', 'jump', 'attack', 'skill', 'hp', 'mp', 'food', 'interact', 'bark', 'melody', 'js1', 'js2', 'js3', 'js4', 'dex', 'job', 'quest', 'dodge'].includes(act)) {
          e.preventDefault();
        }
        this.press(act);
      }
      if (e.code === 'Space' || e.code === 'Tab') e.preventDefault();
      this.gesture();
    }, { passive: false });

    window.addEventListener('keyup', (e) => {
      if (this.isTextTarget(e.target)) return;
      const act = KEYMAP[e.code];
      if (act) {
        this.release(act);
        if (['left', 'right', 'up', 'down'].includes(act)) e.preventDefault();
      }
    });

    window.addEventListener('blur', () => { this.down.clear(); this.justDown.clear(); this.dblTap.clear(); });
  },
  is(act) { return this.down.has(act); },
  pressed(act) { return this.justDown.has(act); },
  /** 같은 방향키 더블탭 — 호출하면 한 번만 소비된다 */
  doubleTap(act) {
    if (!this.dblTap.has(act)) return false;
    this.dblTap.delete(act);
    return true;
  },
  endFrame() { this.justDown.clear(); this.dblTap.clear(); },
  reset() { this.down.clear(); this.justDown.clear(); this.dblTap.clear(); this.lastTap.left = 0; this.lastTap.right = 0; }
};
