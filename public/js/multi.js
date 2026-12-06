'use strict';
/* ============================================================
   단풍 RPG — 3-2단계: 협동 멀티플레이 (클라이언트)
   ------------------------------------------------------------
   · 방 만들기 / 방 코드로 참가 / 방 나가기 (?room=CODE 초대 링크)
   · 같은 방 사람끼리 같은 맵에서 서로의 캐릭터를 실시간으로 그린다
   · 같은 맵의 몬스터·보스는 그 맵에 가장 먼저 들어온 사람(방장 계열)이
     시뮬레이션하고, 나머지는 스냅샷을 받아 그대로 그린다.
   · 방에 들어가지 않은 기본 상태에서는 이 파일의 어떤 코드도 월드에
     손대지 않는다 (싱글플레이 100% 동일).
   ============================================================ */

const NET_MAX_PLAYERS = 4;
const NET_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const NET_STATE_TICK = 0.066;    // 내 위치/상태 전송 (초당 ~15)
const NET_MOB_TICK = 0.1;        // 몬스터 스냅샷 (초당 10)
const NET_INTERP = 0.12;         // 원격 캐릭터 보간 지연
const NET_STALE = 6;             // 이 시간 동안 소식이 없으면 퇴장 처리
const NET_RETRY_MAX = 3;
const NET_EMOJIS = ['👋', '😂', '👍', '😮', '🔥', '🎉', '❤️', '💀'];
const NET_NAME_KEY = 'maple-rpg-nick';
const NET_DEFAULT_NAME = '유준';

/* ============================================================
   RemotePlayer — 남의 캐릭터 하나
   Art.drawPlayer 가 그대로 읽는 필드를 갖고 있어서, 같은 스프라이트·
   같은 애니메이션 규칙으로 그려진다.
   ============================================================ */
class RemotePlayer {
  constructor(info) {
    const d = info || {};
    this.id = d.id || '';
    this.name = d.name || '모험가';
    this.level = Number(d.lv) || 1;
    this.job = d.job || null;
    this.job2 = d.job2 || null;
    this.mapId = d.map || 'town';
    this.x = Number(d.x) || 0;
    this.y = Number(d.y) || 452;

    this.facing = 1;
    this.vx = 0;
    this.vy = 0;
    this.onGround = true;
    this.climbing = null;
    this.walkPhase = 0;
    this.attackTimer = 0;
    this.attackKind = 'basic';
    this.attackStep = 1;
    this.dead = false;
    this.invuln = 0;
    this.hp = 1;
    this.maxHp = 1;
    this.equip = {};          // 남의 장비는 동기화하지 않는다 (직업 시트만 공유)
    this.bondBest = 0;        // 게스트가 가진 최고 인연 하나 (합주 게이지 +최대 5)
    this.bondGauge = 0;
    this.samples = [];
    this.lastRecv = 0;
    this.bubble = null;
  }

  get jobData() { return (this.job && typeof JOBS !== 'undefined') ? JOBS[this.job] : null; }
  get job2Data() { return (this.job2 && typeof JOBS2 !== 'undefined') ? JOBS2[this.job2] : null; }
  get jobName() { const j2 = this.job2Data; if (j2) return j2.name; const j = this.jobData; return j ? j.name : '초보자'; }
  get jobColor() { const j2 = this.job2Data; if (j2) return j2.color; const j = this.jobData; return j ? j.color : '#d8b87c'; }
  enhLevel() { return 0; }

  /** 서버에서 온 상태 한 조각을 보간 버퍼에 넣는다 */
  push(p, now) {
    if (!p) return;
    const s = {
      t: now,
      x: Number(p.x) || 0,
      y: Number(p.y) || 0,
      facing: p.facing === -1 ? -1 : 1,
      vx: Number(p.vx) || 0,
      vy: Number(p.vy) || 0,
      g: !!p.g,
      climb: !!p.climb,
      walk: Number(p.walk) || 0,
      at: Number(p.at) || 0,
      ak: p.ak || 'basic',
      as: Number(p.as) || 1
    };
    this.lastRecv = now;
    this.mapId = p.map || this.mapId;
    this.level = Number(p.lv) || this.level;
    this.job = p.job || null;
    this.job2 = p.job2 || null;
    this.hp = Number(p.hp) || 0;
    this.maxHp = Math.max(1, Number(p.mhp) || 1);
    this.bondBest = Math.max(0, Math.min(5, Math.floor(Number(p.bb) || 0)));
    this.bondGauge = Math.max(0, Math.min(45, Math.floor(Number(p.bg) || 0)));
    this.dead = !!p.dead;
    this.facing = s.facing;
    this.attackKind = s.ak;
    this.attackStep = s.as;
    this.samples.push(s);
    if (this.samples.length > 12) this.samples.shift();
    /* 첫 샘플이면 곧바로 그 자리에 세운다 (화면 구석에서 미끄러져 오지 않게) */
    if (this.samples.length === 1) { this.x = s.x; this.y = s.y; }
  }

  say(text, kind) {
    this.bubble = { text: String(text || '').slice(0, 80), t: kind === 'emoji' ? 3.0 : 5.0, kind: kind || 'chat' };
  }

  update(dt, game) {
    const now = Net.now();
    const S = this.samples;
    if (S.length === 1) { this.x = S[0].x; this.y = S[0].y; }
    else if (S.length > 1) {
      const target = now - NET_INTERP;
      let i = S.length - 1;
      while (i > 0 && S[i].t > target) i--;
      const a = S[i];
      const b = S[i + 1] || a;
      const span = b.t - a.t;
      const k = span > 0.001 ? clamp((target - a.t) / span, 0, 1) : 1;
      this.x = lerp(a.x, b.x, k);
      this.y = lerp(a.y, b.y, k);
    }
    const last = S.length ? S[S.length - 1] : null;
    if (last) {
      this.onGround = last.g;
      this.climbing = last.climb ? { y: 0 } : null;
      this.vx = last.vx;
      this.vy = last.vy;
      this.attackTimer = Math.max(0, last.at - (now - last.t));
    }
    if (this.climbing) this.walkPhase += 30 * dt;
    else if (this.onGround && Math.abs(this.vx) > 24) this.walkPhase += Math.abs(this.vx) * dt * 0.035;
    if (this.bubble) {
      this.bubble.t -= dt;
      if (this.bubble.t <= 0) this.bubble = null;
    }
  }

  draw(ctx, cam, game, time) {
    if (!game || this.mapId !== game.player.mapId) return;
    const sx = Math.round(this.x - cam.x);
    if (sx < -140 || sx > GAME_W + 140) return;
    ctx.save();
    ctx.fillStyle = 'rgba(20,40,20,0.18)';
    ctx.beginPath();
    ctx.ellipse(sx, this.y + 1, 15, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    Art.drawPlayer(ctx, sx, this.y, this, time);
    this.drawTag(ctx, sx);
  }

  drawTag(ctx, sx) {
    const lift = (typeof Art !== 'undefined' && Art.playerTagLift) ? Art.playerTagLift() : 0;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `bold 11px ${FONT}`;
    const tw = ctx.measureText(this.name).width;
    const ny = this.y - 96 - lift;
    ctx.fillStyle = 'rgba(18,26,38,0.55)';
    ctx.fillRect(sx - tw / 2 - 5, ny, tw + 10, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(this.name, sx, ny + 12);

    const tag = this.job ? this.jobName : '';
    if (tag) {
      ctx.font = `bold 9px ${FONT}`;
      const jw = ctx.measureText(tag).width + 8;
      ctx.fillStyle = 'rgba(18,26,38,0.6)';
      ctx.fillRect(sx - jw / 2, ny - 15, jw, 14);
      ctx.fillStyle = this.jobColor;
      ctx.fillText(tag, sx, ny - 4);
    }

    /* 남의 HP — 이름표 아래 얇은 바 */
    if (!this.dead && this.maxHp > 0) {
      const w = 34;
      ctx.fillStyle = 'rgba(10,10,10,0.65)';
      ctx.fillRect(sx - w / 2 - 1, ny + 18, w + 2, 4);
      ctx.fillStyle = '#3a1010';
      ctx.fillRect(sx - w / 2, ny + 19, w, 2);
      ctx.fillStyle = '#7fe07a';
      ctx.fillRect(sx - w / 2, ny + 19, w * clamp(this.hp / this.maxHp, 0, 1), 2);
    }

    if (this.bubble) this.drawBubble(ctx, sx, ny - 22);
    ctx.restore();
  }

  drawBubble(ctx, sx, by) {
    const text = this.bubble.text || '';
    if (!text) return;
    const emoji = this.bubble.kind === 'emoji';
    ctx.font = emoji ? `18px ${FONT}` : `bold 12px ${FONT}`;
    const tw = Math.max(24, ctx.measureText(text).width + 16);
    const h = emoji ? 28 : 22;
    const a = clamp(this.bubble.t / 0.4, 0, 1);
    const x = clamp(sx - tw / 2, 4, GAME_W - tw - 4);
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(20,26,36,0.88)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, by - h, tw, h, 6);
    else ctx.rect(x, by - h, tw, h);
    ctx.fill();
    ctx.strokeStyle = 'rgba(226,180,90,0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
    /* 꼬리 */
    ctx.beginPath();
    ctx.moveTo(sx - 4, by);
    ctx.lineTo(sx + 4, by);
    ctx.lineTo(sx, by + 5);
    ctx.closePath();
    ctx.fillStyle = 'rgba(20,26,36,0.88)';
    ctx.fill();
    ctx.fillStyle = emoji ? '#ffe9b8' : '#fff6e4';
    ctx.textAlign = 'center';
    ctx.fillText(text, x + tw / 2, by - (emoji ? 7 : 6));
    ctx.globalAlpha = 1;
  }
}

/* ============================================================
   Net — 방 연결 / 프로토콜 / 동기화
   ============================================================ */
const Net = {
  active: false,
  status: 'idle',        // idle | connecting | online | retrying | error
  game: null,
  ws: null,
  code: '',
  name: NET_DEFAULT_NAME,
  selfId: null,
  hostId: null,
  max: NET_MAX_PLAYERS,
  members: new Map(),    // id -> { id, name, lv, job, job2, map }
  remotes: new Map(),    // id -> RemotePlayer
  claims: {},            // map -> id (그 맵을 시뮬레이션하는 사람)
  message: '',
  messageGood: false,
  chatOpen: false,
  chatEl: null,
  sendT: 0,
  mobT: 0,
  pingT: 0,
  retryT: 0,
  retryCount: 0,
  noRetry: false,
  monsterSeq: 0,
  lastFrameNet: false,

  now() {
    return (typeof performance !== 'undefined' && performance.now) ? performance.now() / 1000 : Date.now() / 1000;
  },

  init(game) {
    this.game = game;
    this.loadName();
    if (typeof document === 'undefined') return;
    this.chatEl = document.getElementById('chatinput');
    const el = this.chatEl;
    if (el && el.addEventListener) {
      el.addEventListener('keydown', (e) => {
        if (e.code === 'Enter' || e.key === 'Enter') { e.preventDefault(); this.submitChat(); }
        else if (e.code === 'Escape' || e.key === 'Escape') { e.preventDefault(); this.closeChat(); }
        if (e.stopPropagation) e.stopPropagation();
      });
      el.addEventListener('blur', () => {
        if (this.chatOpen) setTimeout(() => { if (this.chatOpen) this.closeChat(); }, 80);
      });
    }
    /* ?room=CODE 초대 링크 — 게임이 뜨면 바로 그 방으로 */
    const auto = this.urlRoomCode();
    if (auto) setTimeout(() => { if (!this.active) this.joinRoom(auto); }, 900);
  },

  /* ---------------- 닉네임 (방에서 보일 이름) ---------------- */
  loadName() {
    try {
      const v = localStorage.getItem(NET_NAME_KEY);
      if (v) this.name = String(v).slice(0, 12);
    } catch (e) { /* private mode */ }
    return this.name;
  },

  setName(n) {
    const v = String(n || '').replace(/[<>&\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 12);
    this.name = v || NET_DEFAULT_NAME;
    try { localStorage.setItem(NET_NAME_KEY, this.name); } catch (e) { /* private mode */ }
    return this.name;
  },

  /* ---------------- 코드 / 주소 ---------------- */
  makeCode() {
    let out = '';
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const buf = new Uint8Array(5);
      crypto.getRandomValues(buf);
      for (let i = 0; i < 5; i++) out += NET_CODE_ALPHABET[buf[i] % NET_CODE_ALPHABET.length];
    } else {
      for (let i = 0; i < 5; i++) out += NET_CODE_ALPHABET[Math.floor(Math.random() * NET_CODE_ALPHABET.length)];
    }
    return out;
  },

  normalizeCode(code) {
    return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  },

  wsUrl(code) {
    try {
      const loc = (typeof location !== 'undefined') ? location : null;
      if (!loc || !loc.host) return '';
      const proto = (loc.protocol === 'https:') ? 'wss:' : 'ws:';
      return proto + '//' + loc.host + '/ws/room/' + code;
    } catch (e) { return ''; }
  },

  inviteUrl(code) {
    const c = code || this.code;
    try {
      const loc = (typeof location !== 'undefined') ? location : null;
      if (!loc || !loc.origin) return '?room=' + c;
      return loc.origin + (loc.pathname || '/') + '?room=' + c;
    } catch (e) { return '?room=' + c; }
  },

  urlRoomCode() {
    try {
      const q = (typeof location !== 'undefined' && location.search) ? location.search : '';
      const m = /[?&]room=([A-Za-z0-9]{4,8})/.exec(q);
      return m ? m[1].toUpperCase() : '';
    } catch (e) { return ''; }
  },

  /* ---------------- 방 만들기 / 참가 / 나가기 ---------------- */
  createRoom() {
    if (this.active) return false;
    return this.connect(this.makeCode());
  },

  joinRoom(code) {
    if (this.active) return false;
    const c = this.normalizeCode(code);
    if (c.length < 4) {
      this.setMessage('방 코드는 영문·숫자 4~8자입니다', false);
      if (typeof UI !== 'undefined') UI.toast('방 코드를 확인해 주세요', '#ffb3b3');
      return false;
    }
    return this.connect(c);
  },

  connect(code, isRetry) {
    if (typeof WebSocket === 'undefined') {
      this.setMessage('이 브라우저에서는 멀티플레이를 사용할 수 없습니다', false);
      return false;
    }
    const url = this.wsUrl(code);
    if (!url) {
      this.setMessage('멀티플레이 서버 주소를 찾지 못했습니다', false);
      return false;
    }
    this.closeSocket();
    this.code = code;
    this.status = 'connecting';
    this.noRetry = false;
    if (!isRetry) this.retryCount = 0;
    this.selfId = null;
    this.hostId = null;
    this.claims = {};
    this.remotes.clear();
    this.members.clear();
    this.active = true;
    this.setMessage('방 ' + code + ' 에 연결하는 중...', true);

    let ws = null;
    try { ws = new WebSocket(url); } catch (e) { this.fail('멀티플레이 서버에 연결하지 못했습니다'); return false; }
    this.ws = ws;
    ws.onopen = () => { this.sendJoin(); };
    ws.onmessage = (ev) => {
      let data = null;
      try { data = JSON.parse(ev && ev.data); } catch (e) { return; }
      this.handle(data);
    };
    ws.onclose = (ev) => this.onClose(ev);
    ws.onerror = () => { /* onclose가 이어서 처리한다 */ };
    if (this.game) this.refreshGhosts(this.game);
    return true;
  },

  closeSocket() {
    const ws = this.ws;
    this.ws = null;
    if (!ws) return;
    try { ws.onclose = null; ws.onmessage = null; ws.close(); } catch (e) { /* ignore */ }
  },

  leave(silent) {
    this.closeSocket();
    this.clearRoom();
    this.setMessage('방에서 나왔습니다', true);
    if (!silent && typeof UI !== 'undefined') {
      UI.toast('협동 방에서 나왔습니다', '#ffe9a6');
      if (UI.panel === 'multi') UI.renderMulti();
    }
  },

  clearRoom() {
    this.active = false;
    this.status = 'idle';
    this.selfId = null;
    this.hostId = null;
    this.claims = {};
    this.remotes.clear();
    this.members.clear();
    this.closeChat();
    if (this.game) this.refreshGhosts(this.game);
  },

  fail(msg) {
    this.noRetry = true;
    this.closeSocket();
    this.clearRoom();
    this.status = 'error';
    this.setMessage(msg, false);
    if (typeof UI !== 'undefined') {
      UI.toast(msg, '#ffb3b3');
      if (UI.panel === 'multi') UI.renderMulti();
    }
  },

  setMessage(msg, good) {
    this.message = msg || '';
    this.messageGood = !!good;
    if (typeof UI !== 'undefined' && UI.panel === 'multi' && UI.renderMulti) UI.renderMulti();
  },

  /* ---------------- 전송 ---------------- */
  socketOpen() {
    return !!(this.ws && this.ws.readyState === 1);
  },

  send(obj) {
    if (!this.socketOpen()) return false;
    try { this.ws.send(JSON.stringify(obj)); return true; } catch (e) { return false; }
  },

  sendJoin() {
    const g = this.game;
    const p = g && g.player;
    this.send({
      t: 'join', code: this.code, name: this.name || NET_DEFAULT_NAME,
      lv: p ? p.level : 1,
      job: p ? p.job : null,
      job2: p ? p.job2 : null,
      map: p ? p.mapId : 'town',
      x: p ? Math.round(p.x) : 0,
      y: p ? Math.round(p.y) : 452
    });
  },

  sendState(game) {
    const p = game && game.player;
    if (!p) return;
    /* 3단계 — 합주 게이지: 호스트 인연 합 + 게스트 최고 인연 */
    let bg = 0, bb = 0;
    if (typeof Story !== 'undefined') bg = Story.bondGauge();
    if (typeof BOND_NPCS !== 'undefined' && p.story && p.story.bonds) {
      for (const npc of BOND_NPCS) {
        const t = Math.max(0, Math.min(3, Math.floor(Number(p.story.bonds[npc.id]) || 0)));
        if (t > 0) bb = Math.max(bb, BOND_TIERS[t - 1].gauge);
      }
    }
    this.send({
      t: 'state',
      p: {
        map: p.mapId,
        x: Math.round(p.x), y: Math.round(p.y), facing: p.facing === -1 ? -1 : 1,
        vx: Math.round(p.vx || 0), vy: Math.round(p.vy || 0),
        g: p.onGround ? 1 : 0, climb: p.climbing ? 1 : 0,
        walk: +((p.walkPhase || 0)).toFixed(2),
        at: +((p.attackTimer || 0)).toFixed(2), ak: p.attackKind || 'basic', as: p.attackStep || 1,
        job: p.job || null, job2: p.job2 || null, lv: p.level,
        hp: Math.round(p.hp), mhp: p.maxHp, dead: p.dead ? 1 : 0,
        bg: bg, bb: bb
      }
    });
  },

  sendChat(text) {
    const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!t || !this.active) return false;
    this.send({ t: 'chat', text: t });
    const me = this.members.get(this.selfId);
    if (me) me.bubble = null;
    if (typeof UI !== 'undefined') UI.toast('나: ' + t, '#cfe8ff');
    return true;
  },

  sendEmoji(e) {
    if (!this.active || !e) return false;
    this.send({ t: 'emoji', e });
    return true;
  },

  /* ---------------- 채팅 입력 ---------------- */
  openChat(game) {
    if (!this.active) return false;
    if (this.chatOpen) return true;
    this.chatOpen = true;
    const el = this.chatEl || (typeof document !== 'undefined' ? document.getElementById('chatinput') : null);
    this.chatEl = el;
    if (el) {
      if (el.classList) el.classList.add('show');
      if (el.focus) { try { el.focus(); el.value = ''; } catch (e) { /* ignore */ } }
    }
    if (game) game.paused = false;
    return true;
  },

  closeChat() {
    if (!this.chatOpen) return;
    this.chatOpen = false;
    const el = this.chatEl;
    if (el) {
      if (el.classList) el.classList.remove('show');
      if (el.blur) { try { el.blur(); } catch (e) { /* ignore */ } }
    }
  },

  submitChat() {
    const el = this.chatEl;
    const text = el ? el.value : '';
    this.closeChat();
    return this.sendChat(text);
  },

  /* ---------------- 수신 ---------------- */
  handle(m) {
    if (!m || typeof m.t !== 'string') return;
    const game = this.game;

    if (m.t === 'welcome') {
      this.selfId = m.you;
      this.hostId = m.host;
      this.max = m.max || NET_MAX_PLAYERS;
      if (m.code) this.code = m.code;
      this.claims = m.claims || {};
      this.remotes.clear();
      this.members.clear();
      const p = game && game.player;
      this.members.set(m.you, {
        id: m.you, name: this.name || NET_DEFAULT_NAME, lv: p ? p.level : 1,
        job: p ? p.job : null, job2: p ? p.job2 : null, map: p ? p.mapId : 'town'
      });
      for (const info of (m.members || [])) this.addMember(info);
      this.status = 'online';
      this.retryCount = 0;
      this.sendT = 0;
      this.mobT = 0;
      this.pingT = 6;
      this.setMessage('방 ' + this.code + ' · ' + this.members.size + '/' + this.max + '명', true);
      if (this.game) this.refreshGhosts(this.game);
      if (typeof UI !== 'undefined') {
        UI.toast('협동 방 ' + this.code + ' 에 들어왔습니다 (' + this.members.size + '/' + this.max + ')', '#ffe9a6');
        const others = this.members.size - 1;
        if (others > 0) UI.toast('같은 맵에 있으면 서로 보입니다 · Enter 채팅', '#dcefff');
        if (UI.panel === 'multi') UI.renderMulti();
      }
      return;
    }

    if (m.t === 'joined') {
      this.addMember(m.m);
      if (typeof UI !== 'undefined') {
        UI.toast((m.m && m.m.name ? m.m.name : '친구') + ' 님이 들어왔습니다', '#cfe8ff');
        if (UI.panel === 'multi') UI.renderMulti();
      }
      return;
    }

    if (m.t === 'left') {
      const rp = this.remotes.get(m.id);
      const name = rp ? rp.name : '친구';
      this.remotes.delete(m.id);
      this.members.delete(m.id);
      if (typeof UI !== 'undefined') {
        UI.toast(name + ' 님이 나갔습니다', '#ffd9a0');
        if (UI.panel === 'multi') UI.renderMulti();
      }
      return;
    }

    if (m.t === 'host') {
      this.hostId = m.id;
      if (this.game) this.refreshGhosts(this.game);
      return;
    }

    if (m.t === 'claim') {
      if (m.id) this.claims[m.map] = m.id;
      else delete this.claims[m.map];
      if (this.game) this.refreshGhosts(this.game);
      return;
    }

    if (m.t === 'state') {
      if (!m.p) return;
      let rp = this.remotes.get(m.id);
      if (!rp) {
        const info = this.members.get(m.id) || { id: m.id };
        rp = new RemotePlayer(info);
        this.remotes.set(m.id, rp);
      }
      rp.push(m.p, this.now());
      const mem = this.members.get(m.id);
      if (mem) { mem.map = m.p.map || mem.map; mem.lv = Number(m.p.lv) || mem.lv; mem.job = m.p.job || mem.job; mem.job2 = m.p.job2 || mem.job2; }
      return;
    }

    if (m.t === 'chat' || m.t === 'emoji') {
      const rp = this.remotes.get(m.id);
      if (rp) rp.say(m.t === 'emoji' ? m.e : m.text, m.t);
      return;
    }

    if (m.t === 'dmg') {
      if (!this.isAuthorityFor(m.map)) return;
      const mon = this.findMonster(m.sid);
      if (!mon || mon.state === 'dead') return;
      mon.takeDamage(
        clamp(Number(m.dmg) || 0, 0, 99999),
        Number(m.fromX) || mon.x,
        m.kind || 'basic', !!m.crit, this.game,
        { knock: Number(m.knock) || 1, step: Number(m.step) || 1, attr: m.attr || 'physical' }
      );
      return;
    }

    if (m.t === 'kill') {
      if (!this.active || this.isAuthorityFor(m.map)) return;
      if (!this.game || m.map !== this.game.player.mapId) return;
      const mon = this.findMonster(m.sid);
      if (!mon || mon.state === 'dead') return;
      mon.hp = 0;
      mon.die(this.game);
      return;
    }

    if (m.t === 'calm') {
      if (!this.isAuthorityFor(m.map)) return;
      if (!this.game || m.map !== this.game.player.mapId) return;
      const mon = this.findMonster(m.sid);
      if (mon && this.game.calmBoss) this.game.calmBoss(mon);
      return;
    }

    if (m.t === 'reson') {
      if (!this.isAuthorityFor(m.map)) return;
      if (!this.game || m.map !== this.game.player.mapId) return;
      const mon = this.findMonster(m.sid);
      if (mon && mon.state === 'resonate' && typeof mon.resonateByMelody === 'function') {
        mon.resonateByMelody(this.game);
      }
      return;
    }

    if (m.t === 'mob') {
      if (this.isAuthorityFor(m.map)) return;
      if (!this.game || m.map !== this.game.player.mapId) return;
      if (Array.isArray(m.list)) this.applyMobs(m.list);
      return;
    }

    if (m.t === 'hz') {
      if (this.isAuthorityFor(m.map)) return;
      if (!this.game || m.map !== this.game.player.mapId) return;
      if (m.hz && m.hz.kind) this.game.hazards.push(Object.assign({}, m.hz, { hit: false }));
      return;
    }

    if (m.t === 'full') {
      this.fail('방이 가득 찼습니다 (최대 ' + (m.max || NET_MAX_PLAYERS) + '명)');
      return;
    }

    if (m.t === 'pong') return;

    if (m.t === 'error') {
      this.setMessage(String(m.error || '멀티플레이 오류'), false);
      return;
    }
  },

  addMember(info) {
    if (!info || !info.id || info.id === this.selfId) return;
    this.members.set(info.id, {
      id: info.id, name: info.name || '모험가', lv: Number(info.lv) || 1,
      job: info.job || null, job2: info.job2 || null, map: info.map || 'town'
    });
    if (!this.remotes.has(info.id)) this.remotes.set(info.id, new RemotePlayer(info));
  },

  onClose() {
    this.ws = null;
    if (!this.active) return;
    if (this.noRetry) { this.clearRoom(); return; }
    this.retryCount++;
    if (this.retryCount > NET_RETRY_MAX) {
      this.clearRoom();
      this.status = 'error';
      this.setMessage('연결이 끊겼습니다 — 다시 방을 만들어 주세요', false);
      if (typeof UI !== 'undefined') {
        UI.toast('멀티플레이 연결이 끊겼습니다', '#ffb3b3');
        if (UI.panel === 'multi') UI.renderMulti();
      }
      return;
    }
    this.status = 'retrying';
    this.retryT = 1.0 + this.retryCount * 1.2;
    if (typeof UI !== 'undefined') UI.toast('연결이 끊겨 다시 연결합니다... (' + this.retryCount + '/' + NET_RETRY_MAX + ')', '#ffd9a0');
  },

  tryReconnect() {
    if (!this.code) { this.clearRoom(); return; }
    this.connect(this.code, true);
  },

  /* ---------------- 매 프레임 ---------------- */
  update(dt, game) {
    const g = game || this.game;
    if (!this.active) {
      if (this.remotes.size) this.clearRoom();
      return;
    }
    const now = this.now();
    for (const [id, rp] of Array.from(this.remotes.entries())) {
      rp.update(dt, g);
      if (rp.lastRecv > 0 && now - rp.lastRecv > NET_STALE) {
        /* 캐릭터만 지운다 — 방 명단에는 남겨 두어야 돌아왔을 때 이름·직업이 살아난다
           (백그라운드 탭은 화면 갱신만 멈출 뿐 연결은 살아 있다) */
        this.remotes.delete(id);
        if (typeof UI !== 'undefined') {
          UI.toast(rp.name + ' 님의 화면이 잠시 멈췄습니다', '#ffd9a0');
          if (UI.panel === 'multi') UI.renderMulti();
        }
      }
    }
    if (this.status === 'retrying') {
      this.retryT -= dt;
      if (this.retryT <= 0) this.tryReconnect();
      return;
    }
    if (this.status !== 'online') return;

    this.pingT -= dt;
    if (this.pingT <= 0) { this.send({ t: 'ping' }); this.pingT = 15; }
    this.sendT -= dt;
    if (this.sendT <= 0) { this.sendState(g); this.sendT = NET_STATE_TICK; }
    this.mobT -= dt;
    if (this.mobT <= 0) { this.shareMobs(g); this.mobT = NET_MOB_TICK; }
  },

  /* ---------------- 권한 / 유령 몬스터 ---------------- */
  isAuthorityFor(map) {
    if (!this.active) return false;
    const owner = this.claims[map];
    if (owner) return owner === this.selfId;
    return !this.selfId || this.hostId === this.selfId;
  },

  controlsMonster(m) {
    return !this.active || !m || !m.netRemote;
  },

  refreshGhosts(game) {
    const g = game || this.game;
    if (!g || !g.player) return;
    const ghost = this.active && !this.isAuthorityFor(g.player.mapId);
    for (const m of g.monsters) {
      if (!m.sid) this.ensureSid(m);
      m.netRemote = ghost;
      if (ghost) { m.netX = m.x; m.netY = m.y; }
    }
  },

  onMapChange(game) {
    if (!this.active) return;
    this.refreshGhosts(game);
    this.sendT = 0;
    this.mobT = 0;
  },

  ensureSid(m) {
    if (!m) return '';
    if (!m.sid) m.sid = 'x' + (++this.monsterSeq);
    return m.sid;
  },

  findMonster(sid) {
    const g = this.game;
    if (!g || !sid) return null;
    for (const m of g.monsters) if (m.sid === sid) return m;
    return null;
  },

  peersOnMap(map) {
    for (const [id, mem] of this.members) {
      if (id === this.selfId) continue;
      const rp = this.remotes.get(id);
      if (rp && rp.mapId === map) return true;
      if (mem && mem.map === map) return true;
    }
    return false;
  },

  /* ---------------- 몬스터 동기화 ---------------- */
  shareMobs(game) {
    const g = game || this.game;
    if (!g || !g.player) return;
    const map = g.player.mapId;
    if (!this.isAuthorityFor(map)) return;
    if (!this.peersOnMap(map)) return;
    const seen = new Map();
    for (const m of g.monsters) {
      this.ensureSid(m);
      seen.set(m.sid, m);
    }
    const list = [];
    for (const [sid, m] of seen) {
      if (list.length >= 64) break;
      list.push([
        sid, m.type, Math.round(m.x), Math.round(m.y),
        Math.round(m.hp), Math.round(m.maxHp), m.state,
        m.facing || 1, m.pose || '', +((m.anim || 0)).toFixed(2), m.calmReady ? 1 : 0,
        m.state === 'resonate' ? 1 : 0, +(Number(m.resTimer) || 0).toFixed(1), m.b4Tier || 0,
        /* v40 — 엘리트 여부 · 상태이상 남은 시간(0.1초 단위) */
        m.elite ? 1 : 0, this.packStatus(m)
      ]);
    }
    this.send({ t: 'mob', map, list });
  },

  /** 상태이상 — [stun, slow, freeze, burn, bleed, defdown] (0.1초 단위 정수) */
  packStatus(m) {
    const s = m && m.status;
    if (!s) return 0;
    const arr = ['stun', 'slow', 'freeze', 'burn', 'bleed', 'defdown'].map(k => Math.max(0, Math.round((s[k] || 0) * 10)));
    return arr.some(v => v > 0) ? arr : 0;
  },

  applyStatusRow(m, row) {
    if (!m || !Array.isArray(row)) return;
    const keys = ['stun', 'slow', 'freeze', 'burn', 'bleed', 'defdown'];
    for (let i = 0; i < keys.length; i++) {
      const v = (Number(row[i]) || 0) / 10;
      m.status[keys[i]] = v;
    }
    m.refreshSlow();
  },

  applyMobs(list) {
    const g = this.game;
    if (!g || !g.player) return;
    const alive = new Set();
    for (const row of list) {
      if (!Array.isArray(row) || row.length < 7) continue;
      const sid = String(row[0] || '');
      const type = row[1];
      if (!sid || typeof MONSTER_TYPES === 'undefined' || !MONSTER_TYPES[type]) continue;
      const x = Number(row[2]) || 0;
      const y = Number(row[3]) || 0;
      const hp = Number(row[4]) || 0;
      const maxHp = Number(row[5]) || 1;
      const state = row[6] || 'walk';
      const facing = Number(row[7]) || 1;
      const pose = row[8] || '';
      const anim = Number(row[9]) || 0;
      const calm = !!row[10];
      const reson = !!row[11];
      const resTimer = Number(row[12]) || 0;
      const tier = Number(row[13]) || 0;
      const elite = !!row[14];
      const statusRow = row[15];
      alive.add(sid);
      let m = this.findMonster(sid);
      if (!m) {
        m = new Monster(type, x, y, { elite, rollElite: false });
        m.sid = sid;
        m.netRemote = true;
        m.netX = x; m.netY = y;
        m.maxHp = maxHp;
        m.hp = state === 'dead' ? 0 : hp;
        m.state = state === 'dead' ? 'dead' : (state === 'calm' ? 'calm' : (reson ? 'resonate' : 'walk'));
        m.resTimer = resTimer;
        m.calmReady = calm;
        if (tier) m.b4Tier = tier;
        if (statusRow) this.applyStatusRow(m, statusRow);
        m.deadTimer = state === 'dead' ? 0.6 : 0;
        m.facing = facing;
        g.monsters.push(m);
        continue;
      }
      /* 엘리트 여부가 스냅샷과 다르면(재접속·리스폰) 다시 맞춘다 */
      if (m.elite !== elite) {
        m.elite = elite;
        m.name = elite ? '[엘리트] ' + m.cfg.name : m.cfg.name;
        m.w = Math.round(m.cfg.w * (elite ? MONSTER_ELITE.scale : 1));
        m.h = Math.round(m.cfg.h * (elite ? MONSTER_ELITE.scale : 1));
        m.dmg = Math.max(1, Math.round(m.cfg.dmg * (elite ? MONSTER_ELITE.atk : 1)));
      }
      if (statusRow) this.applyStatusRow(m, statusRow);
      m.netRemote = true;
      m.netX = x; m.netY = y;
      m.maxHp = maxHp;
      if (state === 'dead') {
        if (m.state !== 'dead') { m.hp = 0; m.state = 'dead'; m.deadTimer = 0; m.vx = 0; }
      } else if (m.state === 'dead') {
        /* 방장 쪽에서 다시 살아났다 (리스폰) — 그 자리에서 되살린다 */
        m.state = state === 'calm' ? 'calm' : 'walk';
        m.deadTimer = 0;
        m.hp = hp;
      } else if (state === 'calm') {
        m.state = 'calm';
        m.hp = hp;
      } else if (reson) {
        m.state = 'resonate';
        m.resTimer = resTimer;
        m.hp = hp;
      } else {
        /* 스냅샷 HP 는 원칙적으로 내려가기만 한다(타격 예측 유지).
           다만 내 예측으로 0 이 된 몬스터가 상대 쪽에선 살아 있으면 되살린다. */
        m.hp = (m.hp <= 0) ? hp : Math.min(m.hp, hp);
      }
      if (!calm) m.calmReady = false;
      else m.calmReady = true;
      if (tier) m.b4Tier = tier;
      m.facing = facing;
      if (pose) m.pose = pose;
      m.anim = anim;
    }
    /* 방장 쪽에서 사라진 몬스터는 내 화면에서도 정리한다 */
    for (let i = g.monsters.length - 1; i >= 0; i--) {
      const m = g.monsters[i];
      if (!m.netRemote) continue;
      if (alive.has(m.sid)) continue;
      g.monsters.splice(i, 1);
    }
    if (g.respawns && g.respawns.length) g.respawns.length = 0;
  },

  /** 내가 방장이 아닐 수 있는 몬스터를 스냅샷 쪽으로 부드럽게 옮긴다 */
  updateGhost(m, dt) {
    if (!m) return;
    if (m.state === 'dead') { m.deadTimer += dt; return; }
    m.anim += dt;
    const tx = (m.netX === undefined) ? m.x : m.netX;
    const ty = (m.netY === undefined) ? m.y : m.netY;
    const k = clamp(dt * 14, 0, 1);
    m.x = lerp(m.x, tx, k);
    m.y = lerp(m.y, ty, k);
  },

  /* ---------------- 피격 / 처치 / 패턴 ---------------- */
  forwardHit(m, dmg, fromX, kind, crit, opts) {
    if (!this.active || !m || !m.netRemote) return;
    const g = this.game;
    if (!g || !g.player) return;
    this.send({
      t: 'dmg', sid: this.ensureSid(m), map: g.player.mapId,
      dmg: Math.round(Number(dmg) || 0), fromX: Math.round(Number(fromX) || m.x),
      kind: kind || 'basic', crit: crit ? 1 : 0,
      step: (opts && opts.step) || 1, attr: (opts && opts.attr) || 'physical',
      knock: (opts && opts.knock) || 1
    });
  },

  shareKill(m) {
    if (!this.active || !m || m.netRemote) return;
    const g = this.game;
    if (!g || !g.player) return;
    const map = g.player.mapId;
    if (!this.isAuthorityFor(map)) return;
    if (!this.peersOnMap(map)) return;
    this.send({ t: 'kill', sid: this.ensureSid(m), map });
  },

  /** 친구가 멈춘 시간에 공명했다 — 그 맵을 맡은 사람에게 알린다 */
  shareResonate(m) {
    if (!this.active || !m || !m.netRemote) return;
    const g = this.game;
    if (!g || !g.player) return;
    this.send({ t: 'reson', sid: this.ensureSid(m), map: g.player.mapId });
  },

  /** 친구가 연주로 보스를 진정시켰다 — 그 맵을 맡은 사람에게 알린다 */
  shareCalm(m) {
    if (!this.active || !m || !m.netRemote) return;
    const g = this.game;
    if (!g || !g.player) return;
    this.send({ t: 'calm', sid: this.ensureSid(m), map: g.player.mapId });
  },

  shareHazard(hz, game) {
    if (!this.active || !hz) return;
    const g = game || this.game;
    if (!g || !g.player) return;
    if (hz.owner === 'player') return;             // 내 스킬 장판은 내 화면에만
    const map = g.player.mapId;
    if (!this.isAuthorityFor(map)) return;
    if (!this.peersOnMap(map)) return;
    const out = {
      kind: hz.kind, x: Math.round(hz.x), y: Math.round(hz.y), dmg: hz.dmg,
      life: hz.life, maxLife: hz.maxLife, color: hz.color
    };
    if (hz.kind === 'bolt') { out.vx = hz.vx; out.vy = hz.vy; out.r = hz.r; out.style = hz.style; }
    else if (hz.kind === 'shock') { out.dir = hz.dir; out.speed = hz.speed; out.w = hz.w; out.h = hz.h; }
    else if (hz.kind === 'zone') { out.r = hz.r; out.timer = hz.timer; out.owner = hz.owner; }
    else return;
    this.send({ t: 'hz', map, hz: out });
  },

  /* ---------------- 그리기 ---------------- */
  renderList() {
    if (!this.active) return [];
    const out = [];
    for (const rp of this.remotes.values()) out.push(rp);
    return out;
  },

  /* ---------------- 도우미 ---------------- */
  copyText(text) {
    const t = String(text || '');
    if (!t) return false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).catch(() => {});
        return true;
      }
    } catch (e) { /* fallback */ }
    try {
      if (typeof document !== 'undefined' && document.createElement) {
        const ta = document.createElement('textarea');
        ta.value = t;
        document.body.appendChild(ta);
        ta.select();
        if (document.execCommand) document.execCommand('copy');
        document.body.removeChild(ta);
        return true;
      }
    } catch (e) { /* ignore */ }
    return false;
  },

  copyInvite() {
    const url = this.inviteUrl();
    const ok = this.copyText(url);
    const msg = ok ? '초대 링크를 복사했습니다 — 친구에게 붙여넣으세요' : '초대 링크: ' + url;
    this.setMessage(msg, ok);
    if (typeof UI !== 'undefined') UI.toast(msg, '#ffe9a6');
    return ok;
  }
};

/* vm/샌드박스에서도 이름으로 잡을 수 있게 */
if (typeof globalThis !== 'undefined') {
  globalThis.Net = Net;
  globalThis.RemotePlayer = RemotePlayer;
}
